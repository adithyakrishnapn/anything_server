const express = require("express");
const multer = require("multer");
const { auth } = require("../middlewares/auth");
const { requireAdmin } = require("../middlewares/requireAdmin");
const { requireContentEditor } = require("../middlewares/requireContentEditor");
const { csrfProtection } = require("../middlewares/csrfProtection");
const { authLimiter } = require("../middlewares/rateLimiters");
const {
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
} = require("../controllers/contentController");
const Redirect = require("../models/Redirect");
const { asyncHandler } = require("../utils/asyncHandler");
const { z } = require("zod");

const router = express.Router();
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.mimetype)) {
      return callback(new Error("Only JPEG, PNG, WebP, and AVIF images are allowed"));
    }
    return callback(null, true);
  },
});

router.get("/case-studies", listPublishedCaseStudies);
router.get("/case-studies/:slug", getPublishedCaseStudy);
router.get("/clients", listPublishedClients);
router.get("/blog-categories", listCategories);
router.get("/settings/public", getPublicSettings);
router.get("/redirects/resolve", asyncHandler(async (req, res) => {
  const { path } = z.object({
    path: z.string().trim().startsWith("/").max(500),
  }).parse(req.query);
  if (path.startsWith("//")) return res.status(400).json({ message: "Invalid path" });
  const redirect = await Redirect.findOne({ source: path, active: true }).lean();
  if (!redirect) return res.status(404).json({ message: "Redirect not found" });
  return res.json({ destination: redirect.destination, statusCode: redirect.statusCode });
}));

router.use("/admin", auth, csrfProtection);
router.get("/admin/content/blogs", requireContentEditor, listContentBlogs);
router.get("/admin/content/case-studies", requireContentEditor, listAdminCaseStudies);
router.post("/admin/content/case-studies", requireContentEditor, createCaseStudy);
router.put("/admin/content/case-studies/:id", requireContentEditor, updateCaseStudy);
router.delete("/admin/content/case-studies/:id", requireContentEditor, deleteCaseStudy);
router.get("/admin/content/clients", requireContentEditor, listClients);
router.post("/admin/content/clients", requireAdmin, createClient);
router.put("/admin/content/clients/:id", requireAdmin, updateClient);
router.delete("/admin/content/clients/:id", requireAdmin, deleteClient);
router.get("/admin/content/categories", requireContentEditor, listCategories);
router.post("/admin/content/categories", requireContentEditor, createCategory);
router.delete("/admin/content/categories/:id", requireContentEditor, deleteCategory);
router.get("/admin/content/redirects", requireAdmin, listRedirects);
router.post("/admin/content/redirects", requireAdmin, createRedirect);
router.put("/admin/content/redirects/:id", requireAdmin, updateRedirect);
router.delete("/admin/content/redirects/:id", requireAdmin, deleteRedirect);
router.get("/admin/content/settings", requireAdmin, getSettings);
router.put("/admin/content/settings", requireAdmin, updateSettings);
router.get("/admin/content/media", requireContentEditor, listMedia);
router.post("/admin/content/media", requireContentEditor, addMediaRecord);
router.post("/admin/content/media/upload", requireContentEditor, imageUpload.single("file"), uploadMedia);
router.delete("/admin/content/media/:id", requireContentEditor, deleteMedia);
router.post("/admin/content/users", requireAdmin, authLimiter, createEditor);
router.get("/admin/content/users", requireAdmin, listUsers);
router.put("/admin/content/users/:id/role", requireAdmin, updateUserRole);

module.exports = router;
