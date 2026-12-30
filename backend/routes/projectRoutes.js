// routes/projectRoutes.js
const express = require("express");
const router = express.Router();

const {
    addProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject
} = require("../controllers/projectController");

const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const { requireTenant } = require("../middleware/tenantContext");
// Base route is /api/projects (configured in server.js)

router.post("/", protect, requireTenant, authorize("admin", "manager"), addProject);
router.get("/", protect, requireTenant, require("../middleware/authMiddleware").permit("projects", "read"), getProjects);

// ---- NEW ROUTES BELOW ----
router.get("/:id", protect, requireTenant, require("../middleware/authMiddleware").permit("projects", "read"), getProjectById);
router.put("/:id", protect, requireTenant, authorize("admin", "manager"), updateProject);
router.delete("/:id", protect, requireTenant, authorize("admin"), deleteProject);

module.exports = router;