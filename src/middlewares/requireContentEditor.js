function requireContentEditor(req, res, next) {
  if (!req.user || !["admin", "editor"].includes(req.user.role)) {
    return res.status(403).json({ message: "Content editor access required" });
  }
  return next();
}

module.exports = { requireContentEditor };
