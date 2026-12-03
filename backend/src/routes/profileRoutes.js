
const express = require("express");
const router = express.Router();

const {
  createProfile,
  getProfiles
} = require("../controllers/profileController");

// POST /api/profiles
router.post("/", createProfile);

// GET /api/profiles
router.get("/", getProfiles);

module.exports = router;

