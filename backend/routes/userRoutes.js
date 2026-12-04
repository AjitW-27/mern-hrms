const express = require("express");
const router = express.Router();
const { protect, authorize, permit } = require("../middleware/authMiddleware");
const controller = require("../controllers/userController");
const { requireTenant } = require("../middleware/tenantContext");

router.use(protect);
const unavailable = (req, res) => res.status(503).json({ success: false, message: "This action is unavailable until tenant-safe user administration is implemented." });
router.use(authorize("superadmin", "admin", "hr"));

router
  .route("/")
  .get(requireTenant, permit("users", "read"), controller.listUsers)
  .post(requireTenant, unavailable);

router
  .route("/:id")
  .get(requireTenant, permit("users", "read"), controller.getUser)
  .put(requireTenant, authorize("admin"), permit("users", "update"), controller.updateUser)
  .delete(requireTenant, permit("users", "delete"), controller.deleteUser);

router.patch("/:id/role", requireTenant, unavailable);
router.post("/:id/reset-password", requireTenant, authorize("admin"), permit("users", "update"), controller.adminResetPassword);
router.put("/:id/employee", requireTenant, unavailable);

module.exports = router;
