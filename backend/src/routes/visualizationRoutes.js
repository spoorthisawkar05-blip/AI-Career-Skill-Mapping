const express = require("express");
const { getVisualizationSummary } = require("../controllers/visualizationController");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

function optionalAuth(req, _res, next) {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) {
    req.user = verifyToken(auth.slice(7).trim());
  }
  next();
}

router.get("/summary", optionalAuth, getVisualizationSummary);

module.exports = router;
