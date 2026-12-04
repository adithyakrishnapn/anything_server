const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    logo: { type: String, trim: true },
    logoAlt: { type: String, trim: true },
    websiteUrl: { type: String, trim: true },
    industry: { type: String, trim: true },
    description: { type: String, trim: true },
    displayOrder: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
    caseStudy: { type: mongoose.Schema.Types.ObjectId, ref: "CaseStudy" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Client", clientSchema);
