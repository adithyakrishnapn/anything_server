const mongoose = require("mongoose");

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const linkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: String, trim: true },
    content: { type: String, required: true },
    category: { type: String, trim: true, lowercase: true },
    tags: [{ type: String, trim: true, lowercase: true }],
    coverImage: { type: String, trim: true },
    featuredImageAlt: { type: String, trim: true },
    ogImage: { type: String, trim: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    authorName: { type: String, trim: true },
    publishedAt: { type: Date },
    scheduledAt: { type: Date },
    status: { type: String, enum: ["draft", "scheduled", "published"], default: "draft" },
    seoTitle: { type: String, trim: true },
    seoDescription: { type: String, trim: true },
    canonicalOverride: { type: String, trim: true },
    noindex: { type: Boolean, default: false },
    faqs: [faqSchema],
    relatedLinks: [linkSchema],
    readingTime: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Blog", blogSchema);
