const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { getSettings, updateSettings } = require("../controllers/settingController");

const { requireTenant } = require("../middleware/tenantContext");
router.use(protect, requireTenant);
router.get("/", getSettings);
router.put("/", authorizeRoles("superadmin", "admin", "hr"), updateSettings);

module.exports = router;
