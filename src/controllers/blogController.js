const { z } = require("zod");

const Blog = require("../models/Blog");
const Redirect = require("../models/Redirect");
const { asyncHandler } = require("../utils/asyncHandler");
const { toSlug } = require("../utils/slug");
const { invalidatePrefix } = require("../middlewares/cache");
const { generateSitemap } = require("../utils/sitemapHelper");

const webUrlSchema = z.string().url().refine((value) => {
  const { protocol } = new URL(value);
  return protocol === "https:" || protocol === "http:";
}, "URL must use HTTP or HTTPS.");

const createSchema = z.object({
  title: z.string().min(1),
  slug: z.string().optional(),
  excerpt: z.string().optional(),
  content: z.string().min(1),
  category: z.string().trim().max(100).optional(),
  tags: z.union([z.array(z.string()), z.string()]).optional(),
  coverImage: webUrlSchema.optional(),
  featuredImageAlt: z.string().trim().max(300).optional(),
  ogImage: webUrlSchema.optional(),
  authorName: z.string().trim().max(120).optional(),
  scheduledAt: z.string().datetime().optional(),
  status: z.enum(["draft", "scheduled", "published"]).optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  canonicalOverride: webUrlSchema.optional(),
  noindex: z.boolean().optional(),
  faqs: z.array(z.object({
    question: z.string().trim().min(1).max(300),
    answer: z.string().trim().min(1).max(3000),
  })).max(30).optional(),
  relatedLinks: z.array(z.object({
    label: z.string().trim().min(1).max(120),
    href: z.string().trim().startsWith("/").max(500).refine((href) => !href.startsWith("//")),
  })).max(20).optional(),
});

const updateSchema = createSchema.partial();

function normalizeTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => t.trim()).filter(Boolean);
  return String(tags)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function validatePublishedBlog(blog) {
  if (blog.status === "draft") return;
  if (blog.status === "scheduled" && !blog.scheduledAt) {
    const error = new Error("Scheduled blogs need a publish date.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
  const title = blog.seoTitle || blog.title || "";
  const description = blog.seoDescription || blog.excerpt || "";
  if (title.length < 50 || title.length > 60) {
    const error = new Error("Published blogs need an SEO title between 50 and 60 characters.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
  if (description.length < 140 || description.length > 160) {
    const error = new Error("Published blogs need an SEO description between 140 and 160 characters.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
  if (blog.coverImage && !blog.featuredImageAlt) {
    const error = new Error("Published blog images need descriptive alt text.");
    error.status = 400;
    error.expose = true;
    throw error;
  }
}

async function ensureUniqueSlug(base, blogId) {
  const baseSlug = toSlug(base);
  let slug = baseSlug;
  let counter = 2;

  while (await Blog.findOne({ slug, _id: { $ne: blogId } })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
}

async function invalidateBlogCache() {
  await invalidatePrefix("cache:blogs:");
  await invalidatePrefix("cache:blog:");
}

const createBlog = asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body);
  const slugSource = data.slug || data.title;
  const slug = await ensureUniqueSlug(slugSource);

  const blog = new Blog({
    title: data.title,
    slug,
    excerpt: data.excerpt,
    content: data.content,
    category: data.category ? toSlug(data.category) : undefined,
    tags: normalizeTags(data.tags),
    coverImage: data.coverImage,
    featuredImageAlt: data.featuredImageAlt,
    ogImage: data.ogImage,
    author: req.user.id,
    authorName: data.authorName,
    status: data.status || "draft",
    scheduledAt: data.scheduledAt,
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
    canonicalOverride: data.canonicalOverride,
    noindex: data.noindex || false,
    faqs: data.faqs || [],
    relatedLinks: data.relatedLinks || [],
    publishedAt: data.status === "published" ? new Date() : undefined,
  });
  validatePublishedBlog(blog);
  await blog.save();

  await invalidateBlogCache();

  // Regenerate sitemap if blog is published
  if (blog.status === "published") {
    await generateSitemap();
  }

  res.status(201).json({ blog });
});

const listBlogs = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const search = String(req.query.search || "").trim();
  const tags = normalizeTags(req.query.tags);
  const sortField = req.query.sort === "createdAt" ? "createdAt" : "publishedAt";

  const query = { status: "published", noindex: { $ne: true } };
  if (req.query.status && req.query.status !== "published") {
    return res.status(400).json({ message: "Invalid status filter" });
  }
  if (req.query.category) {
    query.category = String(req.query.category).trim().toLowerCase();
  }
  if (search) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { title: { $regex: safeSearch, $options: "i" } },
      { excerpt: { $regex: safeSearch, $options: "i" } },
      { content: { $regex: safeSearch, $options: "i" } },
    ];
  }
  if (tags.length > 0) {
    query.tags = { $in: tags.map((tag) => tag.toLowerCase()) };
  }

  const [items, total] = await Promise.all([
    Blog.find(query)
      .sort({ [sortField]: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Blog.countDocuments(query),
  ]);

  res.json({ items, page, limit, total });
});

const getBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await Blog.findOne({ slug: req.params.slug, status: "published" });
  if (!blog) {
    const redirect = await Redirect.findOne({
      source: `/blog/${req.params.slug}`,
      active: true,
    }).lean();
    if (redirect) {
      return res.status(200).json({ redirect: redirect.destination });
    }
    return res.status(404).json({ message: "Blog not found" });
  }
  return res.json({ blog });
});

const getBlogById = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) {
    return res.status(404).json({ message: "Blog not found" });
  }
  return res.json({ blog });
});

const updateBlog = asyncHandler(async (req, res) => {
  const data = updateSchema.parse(req.body);
  const blog = await Blog.findById(req.params.id);
  if (!blog) {
    return res.status(404).json({ message: "Blog not found" });
  }

  const wasPublished = blog.status === "published";
  const oldSlug = blog.slug;

  if (data.title !== undefined) blog.title = data.title;
  if (data.slug !== undefined || data.title !== undefined) {
    const slugSource = data.slug || blog.title;
    blog.slug = await ensureUniqueSlug(slugSource, blog._id);
  }

  if (data.excerpt !== undefined) blog.excerpt = data.excerpt;
  if (data.content !== undefined) blog.content = data.content;
  if (data.category !== undefined) blog.category = data.category ? toSlug(data.category) : undefined;
  if (data.tags !== undefined) blog.tags = normalizeTags(data.tags);
  if (data.coverImage !== undefined) blog.coverImage = data.coverImage;
  if (data.featuredImageAlt !== undefined) blog.featuredImageAlt = data.featuredImageAlt;
  if (data.ogImage !== undefined) blog.ogImage = data.ogImage;
  if (data.authorName !== undefined) blog.authorName = data.authorName;
  if (data.status !== undefined) blog.status = data.status;
  if (data.scheduledAt !== undefined) blog.scheduledAt = data.scheduledAt;
  if (data.seoTitle !== undefined) blog.seoTitle = data.seoTitle;
  if (data.seoDescription !== undefined) blog.seoDescription = data.seoDescription;
  if (data.canonicalOverride !== undefined) blog.canonicalOverride = data.canonicalOverride;
  if (data.noindex !== undefined) blog.noindex = data.noindex;
  if (data.faqs !== undefined) blog.faqs = data.faqs;
  if (data.relatedLinks !== undefined) blog.relatedLinks = data.relatedLinks;

  if (blog.status === "published" && !blog.publishedAt) {
    blog.publishedAt = new Date();
  }

  validatePublishedBlog(blog);
  await blog.save();
  if (oldSlug !== blog.slug) {
    await Redirect.findOneAndUpdate(
      { source: `/blog/${oldSlug}` },
      { destination: `/blog/${blog.slug}`, statusCode: 301, active: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  await invalidateBlogCache();

  // Regenerate sitemap if blog is published or was published
  if (blog.status === "published" || wasPublished) {
    await generateSitemap();
  }

  return res.json({ blog });
});

const deleteBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findByIdAndDelete(req.params.id);
  if (!blog) {
    return res.status(404).json({ message: "Blog not found" });
  }
  await invalidateBlogCache();

  // Regenerate sitemap if deleted blog was published
  if (blog.status === "published") {
    await generateSitemap();
  }

  return res.json({ ok: true });
});

module.exports = {
  createBlog,
  listBlogs,
  getBlogById,
  getBlogBySlug,
  updateBlog,
  deleteBlog,
};
