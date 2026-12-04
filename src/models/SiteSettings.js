const mongoose = require("mongoose");

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    defaultTitle: { type: String, trim: true },
    defaultDescription: { type: String, trim: true },
    socialLinks: { type: Map, of: String, default: {} },
    contactEmail: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    gaMeasurementId: { type: String, trim: true },
    gscVerification: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SiteSettings", siteSettingsSchema);
