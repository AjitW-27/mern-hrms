const express = require("express");
const router = express.Router();

// ✅ Destructured protect
const { protect, permit } = require("../middleware/authMiddleware");

// ✅ Destructured controller
const { getDashboardSummary } = require("../controllers/dashController");
const { requireTenant } = require("../middleware/tenantContext");

router.get("/summary", protect, requireTenant, permit("dashboard", "read"), getDashboardSummary);

module.exports = router;