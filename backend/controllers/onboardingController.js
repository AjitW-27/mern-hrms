const Onboarding = require("../models/onboardingModel");
const asyncHandler = require("../utils/asyncHandler");
const getAll = asyncHandler(async (req, res) => {
  const employeeIds = await require("../models/employeeModel").find({ tenantId: req.tenantId }).select("_id").lean();
  const allowedIds = employeeIds.map((employee) => employee._id);
  const records = await Onboarding.find({ employee: { $in: allowedIds } })
    .populate("employee", "fullName employeeId department designation avatar")
    .sort({ createdAt: -1 })
    .lean();
  res.json({
    success: true,
    data: records.map((record) => ({
      ...record,
      employeeName: record.employee?.fullName || "Unlinked employee",
    })),
  });
});
const createOne = asyncHandler(async (req, res) => {
  const Employee = require("../models/employeeModel");
  const employee = await Employee.findOne({ _id: req.body.employee, tenantId: req.tenantId }).select("_id").lean();
  if (!employee) return res.status(400).json({ success: false, message: "Select an employee from this organization." });
  res.status(201).json({ success: true, data: await Onboarding.create({ ...req.body, employee: employee._id }) });
});
const updateOne = asyncHandler(async (req, res) => {
  const records = await Onboarding.findById(req.params.id).populate("employee", "tenantId");
  if (!records || String(records.employee?.tenantId) !== String(req.tenantId)) return res.status(404).json({ success:false, message:"Onboarding record not found." });
  const item = await Onboarding.findByIdAndUpdate(req.params.id, req.body, { new:true, runValidators:true });
  res.json({ success:true, data:item });
});
const deleteOne = asyncHandler(async (req, res) => {
  const records = await Onboarding.findById(req.params.id).populate("employee", "tenantId");
  if (!records || String(records.employee?.tenantId) !== String(req.tenantId)) return res.status(404).json({ success:false, message:"Onboarding record not found." });
  await Onboarding.findByIdAndDelete(req.params.id);
  res.json({ success:true, message:"Onboarding record deleted." });
});
module.exports = { getAll, createOne, updateOne, deleteOne };
