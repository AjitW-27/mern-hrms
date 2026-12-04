const express = require("express");
const router = express.Router();
const { addDepartment, getDepartments, updateDepartment, deleteDepartment } = require("../controllers/departmentController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { requireTenant } = require("../middleware/tenantContext");
router.use(protect, requireTenant);

// Routes will now be mounted at /api/departments
router.post("/", authorize("admin", "hr"), addDepartment);
router.get("/", require("../middleware/authMiddleware").permit("departments", "read"), getDepartments);
router.put("/:id", authorize("admin", "hr"), updateDepartment);
router.delete("/:id", authorize("admin", "hr"), deleteDepartment);

module.exports = router;
