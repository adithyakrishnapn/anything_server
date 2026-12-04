function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.expose ? err.message : "Server error";

  if (err && err.code === "LIMIT_FILE_SIZE") {
    status = 413;
    message = "Image exceeds the 20 MB upload limit";
  } else if (err && err.message === "Only JPEG, PNG, WebP, and AVIF images are allowed") {
    status = 400;
    message = err.message;
  }

  if (err && err.name === "ZodError") {
    status = 400;
    message = "Invalid request";
  }

  if (status >= 500) {
    console.error("Request error", err);
  }

  res.status(status).json({ message });
}

module.exports = { errorHandler };
