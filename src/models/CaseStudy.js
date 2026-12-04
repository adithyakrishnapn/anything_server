const mongoose = require("mongoose");

const resultSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const testimonialSchema = new mongoose.Schema(
  {
    quote: { type: String, trim: true },
    name: { type: String, trim: true },
    role: { type: String, trim: true },
  },
  { _id: false }
);

const caseStudySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, required: true, trim: true },
    content: { type: String, trim: true },
    clientName: { type: String, trim: true },
    industry: { type: String, trim: true },
    problem: { type: String, trim: true },
    solution: { type: String, trim: true },
    techStack: [{ type: String, trim: true }],
    results: [resultSchema],
    duration: { type: String, trim: true },
    testimonial: testimonialSchema,
    gallery: [imageSchema],
    liveUrl: { type: String, trim: true },
    relatedServices: [{ type: String, trim: true }],
    status: { type: String, enum: ["draft", "scheduled", "published"], default: "draft" },
    scheduledAt: { type: Date },
    publishedAt: { type: Date },
    seoTitle: { type: String, trim: true },
    seoDescription: { type: String, trim: true },
    canonicalOverride: { type: String, trim: true },
    noindex: { type: Boolean, default: false },
    ogImage: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CaseStudy", caseStudySchema);
