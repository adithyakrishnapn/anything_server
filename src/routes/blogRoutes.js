const express = require("express");
const { auth } = require("../middlewares/auth");
const { requireAdmin } = require("../middlewares/requireAdmin");
const { requireContentEditor } = require("../middlewares/requireContentEditor");
const { csrfProtection } = require("../middlewares/csrfProtection");
const { cache } = require("../middlewares/cache");
const {
  createBlog,
  listBlogs,
  getBlogById,
  getBlogBySlug,
  updateBlog,
  deleteBlog,
} = require("../controllers/blogController");

const router = express.Router();

router.post("/", auth, csrfProtection, requireContentEditor, createBlog);
router.get(
  "/",
  cache((req) => `cache:blogs:${JSON.stringify(req.query)}`, 60),
  listBlogs
);
router.get(
  "/id/:id",
  auth,
  csrfProtection,
  requireContentEditor,
  cache((req) => `cache:blog:id:${req.params.id}`, 120),
  getBlogById
);
router.get(
  "/:slug",
  cache((req) => `cache:blog:${req.params.slug}`, 120),
  getBlogBySlug
);
router.put("/:id", auth, csrfProtection, requireContentEditor, updateBlog);
router.delete("/:id", auth, csrfProtection, requireContentEditor, deleteBlog);

module.exports = router;
