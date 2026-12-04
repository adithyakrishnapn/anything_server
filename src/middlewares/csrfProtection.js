const { corsOrigin } = require("../config/env");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method) || !req.cookies?.accessToken) {
    return next();
  }

  const origin = req.get("origin");
  if (origin !== corsOrigin || req.get("x-requested-with") !== "AnythingVentures") {
    return res.status(403).json({ message: "Invalid request origin" });
  }

  return next();
}

module.exports = { csrfProtection };
