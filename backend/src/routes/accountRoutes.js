const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { getMyAccount, updateMyAccount } = require("../controllers/accountController");

const router = express.Router();

router.get("/me", requireAuth, getMyAccount);
router.put("/me", requireAuth, updateMyAccount);

module.exports = router;
