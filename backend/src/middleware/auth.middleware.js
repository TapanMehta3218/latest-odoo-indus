const { verifyJWT } = require("../services/auth.service");

// ─── Dev bypass ────────────────────────────────────────────────
// When DEV_BYPASS_AUTH=true all routes get a synthetic admin user injected
// so the frontend can call the API without a login screen in development.
const DEV_BYPASS = process.env.DEV_BYPASS_AUTH === "true";
if (DEV_BYPASS) {
  console.warn(
    "[auth] ⚠  DEV_BYPASS_AUTH is ON – all routes are publicly accessible. " +
    "Never use this in production."
  );
}

function requireAuth(req, res, next) {
  // ── Dev bypass ────────────────────────────────────────────────
  if (DEV_BYPASS) {
    req.user = { userId: 1, role: "admin" };
    return next();
  }

  // ── Normal JWT flow ───────────────────────────────────────────
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authorization token required" });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: "Authorization token required" });
  }

  const decoded = verifyJWT(token);
  if (!decoded) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  req.user = decoded;
  return next();
}

function requireRole(...roles) {
  return function roleMiddleware(req, res, next) {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Access denied" });
    }
    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
};
