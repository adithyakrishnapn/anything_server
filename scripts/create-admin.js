require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../src/models/User");
const { dbUrl } = require("../src/config/env");

async function createInitialAdmin() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || "Site Administrator";

  if (!email || !password || password.length < 12) {
    throw new Error("Set BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters.");
  }

  await mongoose.connect(dbUrl);
  if (await User.exists({ role: "admin" })) {
    throw new Error("An administrator already exists. Use the admin panel to add or change users.");
  }

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "admin";
    existing.passwordHash = await bcrypt.hash(password, 12);
    existing.name = name;
    await existing.save();
  } else {
    await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
    });
  }

  console.log(`Created initial administrator ${email}. Remove the bootstrap credentials from the environment.`);
}

createInitialAdmin()
  .catch((error) => {
    console.error("Initial administrator setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
