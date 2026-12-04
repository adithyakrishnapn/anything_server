const { Storage } = require("@google-cloud/storage");
const { randomUUID } = require("crypto");
const path = require("path");

function getBucket() {
  const bucketName = process.env.GCS_BUCKET;
  const projectId = process.env.GCS_PROJECT_ID;
  const clientEmail = process.env.GCS_CLIENT_EMAIL;
  const privateKey = process.env.GCS_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!bucketName || !projectId || !clientEmail || !privateKey) {
    const error = new Error(
      "Configure GCS_BUCKET, GCS_PROJECT_ID, GCS_CLIENT_EMAIL, and GCS_PRIVATE_KEY to enable image uploads."
    );
    error.status = 503;
    error.expose = true;
    throw error;
  }

  const storage = new Storage({
    projectId,
    credentials: { client_email: clientEmail, private_key: privateKey },
  });
  return storage.bucket(bucketName);
}

function safeFilename(filename, mimeType) {
  const extensions = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/avif": ".avif",
  };
  const base = path.basename(filename, path.extname(filename))
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "image";
  return `${base}-${randomUUID()}${extensions[mimeType]}`;
}

function getPublicUrl(bucket, objectName) {
  const publicBaseUrl = process.env.GCS_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (publicBaseUrl) {
    return `${publicBaseUrl}/${objectName.split("/").map(encodeURIComponent).join("/")}`;
  }
  return `https://storage.googleapis.com/${bucket.name}/${objectName
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

module.exports = { getBucket, safeFilename, getPublicUrl };
