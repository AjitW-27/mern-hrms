const express = require("express");
const router = express.Router();
const { protect, authorize, permit } = require("../middleware/authMiddleware");
const { requireTenant } = require("../middleware/tenantContext");
const controller = require("../controllers/enterpriseController");

const adminHr = authorize("superadmin", "admin", "hr");

router.use(protect, requireTenant);

const mountCrud = (path, resource, permissionName) => {
  router
    .route(path)
    .get(permit(permissionName, "read"), controller.list(resource))
    .post(adminHr, permit(permissionName, "create"), controller.create(resource));

  router
    .route(`${path}/:id`)
    .get(permit(permissionName, "read"), controller.getById(resource))
    .put(adminHr, permit(permissionName, "update"), controller.update(resource))
    .delete(adminHr, permit(permissionName, "delete"), controller.remove(resource));
};

mountCrud("/branches", "branches", "organizations");
mountCrud("/designations", "designations", "designation");
mountCrud("/recruitment/jobs", "jobs", "recruitment");
mountCrud("/recruitment/candidates", "candidates", "recruitment");
mountCrud("/recruitment/interviews", "interviews", "recruitment");
mountCrud("/onboarding/tasks", "onboardingTasks", "onboarding");
mountCrud("/leave-policies", "leavePolicies", "leave");
mountCrud("/shifts", "shifts", "attendance");
mountCrud("/attendance/regularizations", "regularizations", "attendance");
mountCrud("/salary-structures", "salaryStructures", "payroll");
mountCrud("/payslips", "payslips", "payroll");
mountCrud("/report-exports", "reportExports", "reports");

router.patch("/attendance/regularizations/:id/review", adminHr, controller.approveRegularization);
router.post("/payslips/generate", adminHr, controller.generatePayslip);
router.get("/reports/hr-summary", adminHr, controller.hrSummaryReport);

module.exports = router;
