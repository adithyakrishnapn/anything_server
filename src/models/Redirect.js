const mongoose = require("mongoose");

const redirectSchema = new mongoose.Schema(
  {
    source: { type: String, required: true, unique: true, trim: true },
    destination: { type: String, required: true, trim: true },
    statusCode: { type: Number, enum: [301, 302], default: 301 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Redirect", redirectSchema);
