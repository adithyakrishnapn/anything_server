const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { z } = require("zod");

const Blog = require("../models/Blog");
const CaseStudy = require("../models/CaseStudy");
const Category = require("../models/Category");
const Client = require("../models/Client");
const Media = require("../models/Media");
const Redirect = require("../models/Redirect");
const SiteSettings = require("../models/SiteSettings");
const User = require("../models/User");
const { getBucket, getPublicUrl, safeFilename } = require("../config/storage");

function hasExpectedImageSignature(file) {
  const buffer = file.buffer;
  if (file.mimetype === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (file.mimetype === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (file.mimetype === "image/webp") {
    return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  }
  if (file.mimetype === "image/avif") {
    return buffer.toString("ascii", 4, 12) === "ftypavif" || buffer.toString("ascii", 4, 12) === "ftypavis";
  }
  return false;
}
const { asyncHandler } = require("../utils/asyncHandler");
const { toSlug } = require("../utils/slug");

const webUrlSchema = z.string().url().refine((value) => {
  const { protocol } = new URL(value);
  return protocol === "https:" || protocol === "http:";
}, "URL must use HTTP or HTTPS.");
const slugSchema = z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const caseStudySchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: slugSchema.optional(),
  summary: z.string().trim().min(1).max(500),
  content: z.string().trim().max(50000).optional(),
  clientName: z.string().trim().max(180).optional(),
  industry: z.string().trim().max(120).optional(),
  problem: z.string().trim().max(5000).optional(),
  solution: z.string().trim().max(10000).optional(),
  techStack: z.array(z.string().trim().max(80)).max(30).optional(),
  results: z.array(z.object({
    label: z.string().trim().min(1).max(120),
    value: z.string().trim().min(1).max(120),
  })).max(30).optional(),
  duration: z.string().trim().max(120).optional(),
  testimonial: z.object({
    quote: z.string().trim().max(3000).optional(),
    name: z.string().trim().max(120).optional(),
    role: z.string().trim().max(120).optional(),
  }).optional(),
  gallery: z.array(z.object({
    url: webUrlSchema,
    alt: z.string().trim().min(1).max(300),
  })).max(30).optional(),
  liveUrl: webUrlSchema.optional(),
  relatedServices: z.array(slugSchema).max(20).optional(),
  status: z.enum(["draft", "scheduled", "published"]).optional(),
  scheduledAt: z.string().datetime().optional(),
  publishedAt: z.string().datetime().optional(),
  seoTitle: z.string().trim().max(70).optional(),
  seoDescription: z.string().trim().max(170).optional(),
  canonicalOverride: webUrlSchema.optional(),
  noindex: z.boolean().optional(),
  ogImage: webUrlSchema.optional(),
}).strict();
const clientSchema = z.object({
  name: z.string().trim().min(1).max(180),
  logo: webUrlSchema.optional(),
  logoAlt: z.string().trim().max(300).optional(),
  websiteUrl: webUrlSchema.optional(),
  industry: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  displayOrder: z.number().int().min(0).max(100000).optional(),
  visible: z.boolean().optional(),
  caseStudy: z.string().optional(),
}).strict();
const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema.optional(),
  description: z.string().trim().max(500).optional(),
}).strict();
const redirectSchema = z.object({
  source: z.string().trim().startsWith("/").max(500),
  destination: z.string().trim().min(1).max(1000),
  statusCode: z.union([z.literal(301), z.literal(302)]).optional(),
  active: z.boolean().optional(),
}).strict();
const settingsSchema = z.object({
  defaultTitle: z.string().trim().min(50).max(60).optional(),
  defaultDescription: z.string().trim().min(140).max(160).optional(),
  socialLinks: z.record(z.string(), webUrlSchema).optional(),
  contactEmail: z.string().trim().email().optional(),
  contactPhone: z.string().trim().max(40).optional(),
  gaMeasurementId: z.string().trim().max(40).optional(),
  gscVerification: z.string().trim().max(200).optional(),
}).strict();
const mediaSchema = z.object({
  url: webUrlSchema,
  alt: z.string().trim().min(1).max(300),
  filename: z.string().trim().max(255).optional(),
  mimeType: z.string().trim().max(120).optional(),
  size: z.number().int().positive().max(20 * 1024 * 1024).optional(),
}).strict();
const editorSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(200),
  role: z.enum(["editor", "admin"]),
}).strict();

function parsePage(query) {
  const parsed = z.object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    status: z.enum(["draft", "scheduled", "published"]).optional(),
    search: z.string().trim().max(200).optional(),
  }).parse(query);
  return parsed;
}

function safeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function listQuery(query) {
  const { page, limit, status, search } = parsePage(query);
  const filter = {};
  if (status) filter.status = status;
  if (search) filter.$or = [
    { title: { $regex: safeRegex(search), $options: "i" } },
    { summary: { $regex: safeRegex(search), $options: "i" } },
    { clientName: { $regex: safeRegex(search), $options: "i" } },
  ];
  return { page, limit, filter };
}

function validatePublishedCaseStudy(study) {
  if (study.status === "draft") return;
  if (study.status === "scheduled" && !study.scheduledAt) {
    const error = new Error("Scheduled case studies need a publish date.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
  const title = study.seoTitle || study.title || "";
  const description = study.seoDescription || study.summary || "";
  if (title.length < 50 || title.length > 60) {
    const error = new Error("Published case studies need an SEO title between 50 and 60 characters.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
  if (description.length < 140 || description.length > 160) {
    const error = new Error("Published case studies need an SEO description between 140 and 160 characters.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
  const required = [study.clientName, study.problem, study.solution];
  if (required.some((value) => !value?.trim() || value.includes("[ADD REAL DATA]"))) {
    const error = new Error("Published case studies need verified client, problem, and solution details.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

async function findUniqueSlug(Model, value, id) {
  const baseSlug = toSlug(value);
  if (!baseSlug) {
    const error = new Error("A title that creates a valid slug is required.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
  let slug = baseSlug;
  let index = 2;
  while (await Model.exists({ slug, ...(id ? { _id: { $ne: id } } : {}) })) {
    slug = `${baseSlug}-${index++}`;
  }
  return slug;
}

const listPublishedCaseStudies = asyncHandler(async (req, res) => {
  const items = await CaseStudy.find({ status: "published", noindex: { $ne: true } })
    .sort({ publishedAt: -1, createdAt: -1 })
    .lean();
  return res.json({ items });
});

const getPublishedCaseStudy = asyncHandler(async (req, res) => {
  const item = await CaseStudy.findOne({
    slug: req.params.slug,
    status: "published",
    noindex: { $ne: true },
  }).lean();
  if (!item) {
    const redirect = await Redirect.findOne({
      source: `/case-studies/${req.params.slug}`,
      active: true,
    }).lean();
    if (redirect) return res.json({ redirect: redirect.destination });
    return res.status(404).json({ message: "Case study not found" });
  }
  return res.json({ item });
});

const listAdminCaseStudies = asyncHandler(async (req, res) => {
  const { page, limit, filter } = listQuery(req.query);
  const [items, total] = await Promise.all([
    CaseStudy.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    CaseStudy.countDocuments(filter),
  ]);
  return res.json({ items, page, limit, total });
});

const createCaseStudy = asyncHandler(async (req, res) => {
  const data = caseStudySchema.parse(req.body);
  const slug = await findUniqueSlug(CaseStudy, data.slug || data.title);
  const item = new CaseStudy({ ...data, slug });
  validatePublishedCaseStudy(item);
  await item.save();
  return res.status(201).json({ item });
});

const updateCaseStudy = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid case study ID" });
  const data = caseStudySchema.partial().parse(req.body);
  const item = await CaseStudy.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Case study not found" });
  const oldSlug = item.slug;
  Object.assign(item, data);
  if (data.slug !== undefined || data.title !== undefined) {
    item.slug = await findUniqueSlug(CaseStudy, data.slug || item.title, item._id);
  }
  validatePublishedCaseStudy(item);
  if (oldSlug !== item.slug) {
    await Redirect.findOneAndUpdate(
      { source: `/case-studies/${oldSlug}` },
      { destination: `/case-studies/${item.slug}`, statusCode: 301, active: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  await item.save();
  return res.json({ item });
});

const deleteCaseStudy = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid case study ID" });
  const item = await CaseStudy.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ message: "Case study not found" });
  return res.json({ ok: true });
});

const listPublishedClients = asyncHandler(async (req, res) => {
  const items = await Client.find({ visible: true })
    .sort({ displayOrder: 1, name: 1 })
    .populate({ path: "caseStudy", match: { status: "published" }, select: "title slug" })
    .lean();
  return res.json({ items });
});

const listClients = asyncHandler(async (req, res) => {
  const { page, limit } = parsePage(req.query);
  const [items, total] = await Promise.all([
    Client.find().sort({ displayOrder: 1, name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Client.countDocuments(),
  ]);
  return res.json({ items, page, limit, total });
});

const createClient = asyncHandler(async (req, res) => {
  const data = clientSchema.parse(req.body);
  if (data.caseStudy && !isValidId(data.caseStudy)) {
    return res.status(400).json({ message: "Invalid case study ID" });
  }
  const item = await Client.create(data);
  return res.status(201).json({ item });
});

const updateClient = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid client ID" });
  const data = clientSchema.partial().parse(req.body);
  if (data.caseStudy && !isValidId(data.caseStudy)) {
    return res.status(400).json({ message: "Invalid case study ID" });
  }
  const item = await Client.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ message: "Client not found" });
  return res.json({ item });
});

const deleteClient = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid client ID" });
  const item = await Client.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ message: "Client not found" });
  return res.json({ ok: true });
});

const listCategories = asyncHandler(async (req, res) => {
  const items = await Category.find().sort({ name: 1 }).lean();
  return res.json({ items });
});

const createCategory = asyncHandler(async (req, res) => {
  const data = categorySchema.parse(req.body);
  const slug = await findUniqueSlug(Category, data.slug || data.name);
  const item = await Category.create({ ...data, slug });
  return res.status(201).json({ item });
});

const deleteCategory = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid category ID" });
  const item = await Category.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ message: "Category not found" });
  return res.json({ ok: true });
});

const listRedirects = asyncHandler(async (req, res) => {
  const items = await Redirect.find().sort({ source: 1 }).lean();
  return res.json({ items });
});

const createRedirect = asyncHandler(async (req, res) => {
  const data = redirectSchema.parse(req.body);
  if (
    data.source.startsWith("//") ||
    data.source === data.destination ||
    !data.destination.startsWith("/") ||
    data.destination.startsWith("//")
  ) {
    return res.status(400).json({ message: "Redirects must use a different local destination path" });
  }
  const item = await Redirect.create(data);
  return res.status(201).json({ item });
});

const updateRedirect = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid redirect ID" });
  const data = redirectSchema.partial().parse(req.body);
  const existing = await Redirect.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Redirect not found" });
  const source = data.source ?? existing.source;
  const destination = data.destination ?? existing.destination;
  if (
    source.startsWith("//") ||
    source === destination ||
    !destination.startsWith("/") ||
    destination.startsWith("//")
  ) {
    return res.status(400).json({ message: "Redirects must use a different local destination path" });
  }
  const item = await Redirect.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  return res.json({ item });
});

const deleteRedirect = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid redirect ID" });
  const item = await Redirect.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ message: "Redirect not found" });
  return res.json({ ok: true });
});

const getSettings = asyncHandler(async (req, res) => {
  const item = await SiteSettings.findOne({ key: "default" }).lean();
  return res.json({ item: item || {} });
});

const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.findOne({ key: "default" })
    .select("defaultTitle defaultDescription socialLinks contactEmail contactPhone gaMeasurementId gscVerification")
    .lean();
  return res.json({ item: settings || {} });
});

const updateSettings = asyncHandler(async (req, res) => {
  const data = settingsSchema.parse(req.body);
  const item = await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $set: data, $setOnInsert: { key: "default" } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return res.json({ item });
});

const listMedia = asyncHandler(async (req, res) => {
  const { page, limit } = parsePage(req.query);
  const [items, total] = await Promise.all([
    Media.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Media.countDocuments(),
  ]);
  return res.json({ items, page, limit, total });
});

const addMediaRecord = asyncHandler(async (req, res) => {
  const data = mediaSchema.parse(req.body);
  const item = await Media.create({ ...data, uploadedBy: req.user.id });
  return res.status(201).json({ item });
});

const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Choose an image to upload" });
  const { alt } = z.object({
    alt: z.string().trim().min(1).max(300),
  }).parse(req.body);
  if (!hasExpectedImageSignature(req.file)) {
    return res.status(400).json({ message: "The uploaded file does not match its image type" });
  }

  const bucket = getBucket();
  const objectName = `media/${safeFilename(req.file.originalname, req.file.mimetype)}`;
  const file = bucket.file(objectName);
  await file.save(req.file.buffer, {
    resumable: false,
    metadata: { contentType: req.file.mimetype, cacheControl: "public, max-age=31536000, immutable" },
  });

  const url = getPublicUrl(bucket, objectName);
  const item = await Media.create({
    url,
    alt,
    filename: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedBy: req.user.id,
  });
  return res.status(201).json({ item });
});

const deleteMedia = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid media ID" });
  const item = await Media.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Media item not found" });
  const bucket = getBucket();
  const publicBaseUrl = process.env.GCS_PUBLIC_BASE_URL?.replace(/\/$/, "");
  const prefix = publicBaseUrl
    ? `${publicBaseUrl}/media/`
    : `https://storage.googleapis.com/${bucket.name}/media/`;
  if (!item.url.startsWith(prefix)) {
    return res.status(400).json({ message: "This media item is not stored in the configured bucket" });
  }
  const objectName = `media/${decodeURIComponent(item.url.slice(prefix.length))}`;
  await bucket.file(objectName).delete({ ignoreNotFound: true });
  await item.deleteOne();
  return res.json({ ok: true });
});

const createEditor = asyncHandler(async (req, res) => {
  const data = editorSchema.parse(req.body);
  const email = data.email.toLowerCase();
  if (await User.exists({ email })) return res.status(409).json({ message: "Email already in use" });
  const user = await User.create({
    name: data.name,
    email,
    passwordHash: await bcrypt.hash(data.password, 12),
    role: data.role,
  });
  return res.status(201).json({
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const items = await User.find({}, "name email role createdAt")
    .sort({ createdAt: -1 })
    .lean();
  return res.json({ items });
});

const updateUserRole = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
  const data = z.object({ role: z.enum(["admin", "editor", "user"]) }).strict().parse(req.body);
  const currentUser = await User.findById(req.params.id);
  if (!currentUser) return res.status(404).json({ message: "User not found" });
  if (currentUser.role === "admin" && data.role !== "admin") {
    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount <= 1) {
      return res.status(409).json({ message: "The last administrator cannot be demoted." });
    }
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role: data.role }, { new: true, runValidators: true });
  return res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});

const listContentBlogs = asyncHandler(async (req, res) => {
  const { page, limit, filter } = listQuery(req.query);
  if (req.query.status && !["draft", "scheduled", "published"].includes(req.query.status)) {
    return res.status(400).json({ message: "Invalid status filter" });
  }
  const blogFilter = { ...filter };
  if (req.query.status) blogFilter.status = req.query.status;
  const [items, total] = await Promise.all([
    Blog.find(blogFilter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Blog.countDocuments(blogFilter),
  ]);
  return res.json({ items, page, limit, total });
});

module.exports = {
  listPublishedCaseStudies,
  getPublishedCaseStudy,
  listAdminCaseStudies,
  createCaseStudy,
  updateCaseStudy,
  deleteCaseStudy,
  listPublishedClients,
  listClients,
  createClient,
  updateClient,
  deleteClient,
  listCategories,
  createCategory,
  deleteCategory,
  listRedirects,
  createRedirect,
  updateRedirect,
  deleteRedirect,
  getSettings,
  getPublicSettings,
  updateSettings,
  listMedia,
  addMediaRecord,
  uploadMedia,
  deleteMedia,
  createEditor,
  listUsers,
  updateUserRole,
  listContentBlogs,
};
