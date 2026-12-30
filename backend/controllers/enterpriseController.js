const crypto = require("crypto");
const asyncHandler = require("../utils/asyncHandler");
const Employee = require("../models/employeeModel");
const Attendance = require("../models/attendanceModel");
const Payroll = require("../models/payrollModel");
const Leave = require("../models/leaveModule");
const {
  Branch,
  Designation,
  Job,
  Candidate,
  Interview,
  OnboardingTask,
  LeavePolicy,
  Shift,
  AttendanceRegularization,
  SalaryStructure,
  Payslip,
  ReportExport
} = require("../models/enterpriseModels");
const { normalizeEmail, assertCandidateTransition } = require("../services/recruitmentWorkflowService");

const registry = {
  branches: { Model: Branch, populate: "organization manager" },
  designations: { Model: Designation, populate: "department" },
  jobs: { Model: Job, populate: "department designation branch postedBy" },
  candidates: { Model: Candidate, populate: "job owner" },
  interviews: { Model: Interview, populate: "candidate job interviewers" },
  onboardingTasks: { Model: OnboardingTask, populate: "employee candidate assignedTo" },
  leavePolicies: { Model: LeavePolicy },
  shifts: { Model: Shift },
  regularizations: { Model: AttendanceRegularization, populate: "employee attendance reviewedBy" },
  salaryStructures: { Model: SalaryStructure, populate: "employee" },
  payslips: { Model: Payslip, populate: "employee generatedBy" },
  reportExports: { Model: ReportExport, populate: "requestedBy" }
};

const resourcePayload = (Model, body) => {
  const payload = { ...body };
  if (!Model.schema.path("status") && Model.schema.path("isActive") && payload.status !== undefined) { if (!["Active", "Inactive"].includes(payload.status)) throw Object.assign(new Error("Status must be Active or Inactive."), { statusCode: 400 }); payload.isActive = payload.status === "Active"; delete payload.status; }
  return payload;
};
const resourceView = (Model, item) => {
  if (!item || Model.schema.path("status") || !Model.schema.path("isActive")) return item;
  const value = item.toObject ? item.toObject() : item;
  return { ...value, status: value.isActive === false ? "Inactive" : "Active" };
};

const getConfig = (resource) => {
  const config = registry[resource];
  if (!config) {
    const err = new Error(`Unknown enterprise resource: ${resource}`);
    err.statusCode = 404;
    throw err;
  }
  return config;
};

const tenantFilter = (Model, req) => Model.schema.path("organization") ? { organization: req.tenantId } : {};

const list = (resource) => asyncHandler(async (req, res) => {
  const { Model, populate } = getConfig(resource);
  const { page = 1, limit = 20, search, status } = req.query;
  const filter = { ...tenantFilter(Model, req) };

  if (status) { if (!Model.schema.path("status") && Model.schema.path("isActive")) filter.isActive = status === "Active"; else filter.status = status; }
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { title: { $regex: search, $options: "i" } },
      { code: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } }
    ];
  }

  const query = Model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
  if (populate) query.populate(populate);

  const [data, total] = await Promise.all([query, Model.countDocuments(filter)]);
  res.json({ success: true, data: data.map(item => resourceView(Model, item)), total, page: Number(page), totalPages: Math.ceil(total / limit) });
});

const create = (resource) => asyncHandler(async (req, res) => {
  const { Model, populate } = getConfig(resource);
  const payload = resourcePayload(Model, req.body);
  if (resource === "candidates") {
    payload.email = normalizeEmail(payload.email);
    if (!payload.email) return res.status(400).json({ success: false, message: "Candidate email is required." });
    const duplicate = await Model.findOne({ job: payload.job || null, email: payload.email });
    if (duplicate) return res.status(409).json({ success: false, message: "A candidate with this email already exists for this job." });
  }
  if (resource === "shifts" && !payload.code) payload.code = "SHIFT-" + crypto.randomBytes(6).toString("hex").toUpperCase();
  if (["jobs", "reportExports"].includes(resource)) payload.postedBy = payload.postedBy || req.user._id;
  if (resource === "reportExports") payload.requestedBy = req.user._id;
  if (resource === "payslips") payload.generatedBy = req.user._id;

  if (Model.schema.path("organization")) payload.organization = req.tenantId;
  const item = await Model.create(payload);
  const data = populate ? await item.populate(populate) : item;
  res.status(201).json({ success: true, message: `${resource} created`, data: resourceView(Model, data) });
});

const getById = (resource) => asyncHandler(async (req, res) => {
  const { Model, populate } = getConfig(resource);
  const query = Model.findOne({ _id: req.params.id, ...tenantFilter(Model, req) });
  if (populate) query.populate(populate);
  const item = await query;
  if (!item) return res.status(404).json({ success: false, message: `${resource} not found` });
  res.json({ success: true, data: resourceView(Model, item) });
});

const update = (resource) => asyncHandler(async (req, res) => {
  const { Model, populate } = getConfig(resource);
  const payload = resourcePayload(Model, req.body);
  if (resource === "candidates") {
    const current = await Model.findOne({ _id: req.params.id, ...tenantFilter(Model, req) }).select("stage email job").lean();
    if (!current) return res.status(404).json({ success: false, message: "candidates not found" });
    if (payload.stage) assertCandidateTransition(current.stage, payload.stage);
    if (payload.email) payload.email = normalizeEmail(payload.email);
  }
  if (Model.schema.path("organization")) payload.organization = req.tenantId;
  const query = Model.findOneAndUpdate({ _id: req.params.id, ...tenantFilter(Model, req) }, payload, { new: true, runValidators: true });
  if (populate) query.populate(populate);
  const item = await query;
  if (!item) return res.status(404).json({ success: false, message: `${resource} not found` });
  res.json({ success: true, message: `${resource} updated`, data: resourceView(Model, item) });
});

const remove = (resource) => asyncHandler(async (req, res) => {
  const { Model } = getConfig(resource);
  const item = await Model.findOneAndDelete({ _id: req.params.id, ...tenantFilter(Model, req) });
  if (!item) return res.status(404).json({ success: false, message: `${resource} not found` });
  res.json({ success: true, message: `${resource} deleted` });
});

const approveRegularization = asyncHandler(async (req, res) => {
  const regularization = await AttendanceRegularization.findById(req.params.id);
  if (!regularization) return res.status(404).json({ success: false, message: "Regularization not found" });

  regularization.status = req.body.status || "Approved";
  regularization.reviewedBy = req.user._id;
  regularization.reviewedAt = new Date();
  regularization.reviewerComment = req.body.comment;
  await regularization.save();

  if (regularization.status === "Approved") {
    await Attendance.findOneAndUpdate(
      { employeeId: regularization.employee, date: regularization.date },
      {
        employeeId: regularization.employee,
        date: regularization.date,
        status: "Present",
        checkIn: regularization.requestedCheckIn,
        checkOut: regularization.requestedCheckOut,
        punchSource: "Manual",
        isManualOverride: true,
        overrideBy: req.user._id,
        overrideReason: regularization.reason
      },
      { upsert: true, new: true }
    );
  }

  res.json({ success: true, message: "Regularization reviewed", data: regularization });
});

const generatePayslip = asyncHandler(async (req, res) => {
  const { employeeId, month, year } = req.body;
  const salary = await SalaryStructure.findOne({ employee: employeeId, isActive: true }).sort({ effectiveFrom: -1 });
  if (!salary) return res.status(404).json({ success: false, message: "Active salary structure not found" });

  const grossPay = salary.earnings.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalDeductions = salary.deductions.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const payslip = await Payslip.findOneAndUpdate(
    { employee: employeeId, month, year },
    { employee: employeeId, month, year, grossPay, totalDeductions, netPay: grossPay - totalDeductions, status: "Generated", generatedBy: req.user._id },
    { upsert: true, new: true, runValidators: true }
  ).populate("employee generatedBy");

  res.status(201).json({ success: true, message: "Payslip generated", data: payslip });
});

const hrSummaryReport = asyncHandler(async (req, res) => {
  const year = Number(req.query.year || new Date().getFullYear());
  const [employees, attendance, leaves, payroll] = await Promise.all([
    Employee.aggregate([{ $group: { _id: "$department", employees: { $sum: 1 }, active: { $sum: { $cond: ["$isActive", 1, 0] } } } }]),
    Attendance.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Leave.aggregate([{ $match: { fromDate: { $gte: new Date(`${year}-01-01`), $lte: new Date(`${year}-12-31`) } } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Payroll.aggregate([{ $match: { year } }, { $group: { _id: "$month", totalNet: { $sum: "$netSalary" }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }])
  ]);

  res.json({ success: true, year, data: { employees, attendance, leaves, payroll } });
});

module.exports = {
  list,
  create,
  getById,
  update,
  remove,
  approveRegularization,
  generatePayslip,
  hrSummaryReport
};
