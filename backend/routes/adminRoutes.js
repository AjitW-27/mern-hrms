const express = require("express");
const router = express.Router();
const {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  assignRole,
  getRoles,
  createRole,
  updateRole,
  updateRoleStatus,
  deleteRole,
  getOrganization,
  updateOrganization,
  getAuditLogs
} = require("../controllers/adminController");
const { protect, authorizeRoles, permit } = require("../middleware/authMiddleware");
const { requireTenant } = require("../middleware/tenantContext");
const roleController = require("../controllers/rbac/role.controller");

router.use(protect, authorizeRoles("superadmin", "admin", "hr"));
const unavailable = (req, res) => res.status(503).json({ success: false, message: "This action is unavailable until tenant-safe administration is implemented." });

router.get("/users", requireTenant, getUsers);
router.post("/users", requireTenant, authorizeRoles("admin", "superadmin", "super_admin"), require("../controllers/adminController").createUser);
router.put("/users/:id", requireTenant, authorizeRoles("admin"), permit("users", "update"), require("../controllers/userController").updateUser);
router.delete("/users/:id", requireTenant, deleteUser);
router.patch("/users/:id/role", requireTenant, unavailable);

router.get("/roles", requireTenant, authorizeRoles("admin", "superadmin", "super_admin"), roleController.getAll);
router.post("/roles", requireTenant, authorizeRoles("admin", "superadmin", "super_admin"), roleController.create);
router.put("/roles/:id", requireTenant, authorizeRoles("admin", "superadmin", "super_admin"), roleController.update);
router.patch("/roles/:id/status", requireTenant, authorizeRoles("admin", "superadmin", "super_admin"), roleController.updateStatus);
router.delete("/roles/:id", requireTenant, authorizeRoles("admin", "superadmin", "super_admin"), roleController.deleteOne);

router.get("/organization", requireTenant, getOrganization);
router.put("/organization", requireTenant, updateOrganization);

router.get("/audit-logs", requireTenant, getAuditLogs);

module.exports = router;
