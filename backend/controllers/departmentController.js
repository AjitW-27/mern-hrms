const Department = require("../models/departmentModel");
const asyncHandler = require("../utils/asyncHandler");

// Employee records are not tenant-owned yet; do not accept a head reference
// or return legacy references until employee ownership can be verified.
const fields = ["name", "code", "description", "isActive", "status"];
const safePayload = body => Object.fromEntries(fields.filter(key => Object.hasOwn(body || {}, key)).map(key => [key, body[key]]));

const addDepartment = asyncHandler(async (req, res) => {
    if (req.body.head) return res.status(400).json({ success: false, message: "Department head assignment is unavailable until employee ownership is verified." });
    if (!req.body.name?.trim() || !req.body.code?.trim()) return res.status(400).json({ message: "Validation failed", errors: [{ field: !req.body.name?.trim() ? "name" : "code", message: "Name and code are required" }] });
    const existing = await Department.findOne({ organization: req.tenantId, code: String(req.body.code).trim().toUpperCase() });
    if (existing) {
        return res.status(400).json({ success: false, message: "Department already exists" });
    }
    // Department uses the tenant-isolation plugin, which requires tenantId.
    // Keep organization for the existing model/API while setting the enforced
    // tenant key from the authenticated request context.
    const newDept = await Department.create({
        ...safePayload(req.body),
        organization: req.tenantId,
        tenantId: String(req.tenantId),
        code: String(req.body.code).trim().toUpperCase(),
        status: req.body.status || "active",
    });
    res.status(201).json({ success: true, data: newDept });
});

const getDepartments = asyncHandler(async (req, res) => {
    const depts = await Department.find({ organization: req.tenantId }).select("-head").sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: depts.map(dept => ({ ...dept, count: null, members: [] })) });
});

const updateDepartment = asyncHandler(async (req, res) => {
    if (req.body.head) return res.status(400).json({ success: false, message: "Department head assignment is unavailable until employee ownership is verified." });
    const department = await Department.findOneAndUpdate({ _id: req.params.id, organization: req.tenantId }, { $set: safePayload(req.body) }, { new: true, runValidators: true, projection: { head: 0 } });
    if (!department) return res.status(404).json({ success: false, message: "Department not found" });
    res.json({ success: true, data: department });
});

const deleteDepartment = asyncHandler(async (req, res) => {
    const department = await Department.findOneAndDelete({ _id: req.params.id, organization: req.tenantId });
    if (!department) return res.status(404).json({ success: false, message: "Department not found" });
    res.json({ success: true, message: "Department deleted" });
});

module.exports = {
    addDepartment,
    getDepartments,
    updateDepartment,
    deleteDepartment,
    getAll: getDepartments,
    createOne: addDepartment,
    updateOne: updateDepartment,
    deleteOne: deleteDepartment
};
