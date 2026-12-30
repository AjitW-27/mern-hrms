const Organization = require("../models/organizationModel");
const asyncHandler = require("../utils/asyncHandler");
const audit = require("../utils/audit");

const editableFields = ["name", "legalName", "industry", "email", "phone", "website", "address", "timezone", "logo", "settings"];
const safePatch = body => Object.fromEntries(editableFields.filter(key => Object.hasOwn(body || {}, key)).map(key => [key, body[key]]));

const listOrganizations = asyncHandler(async (req, res) => {
  const data = await Organization.find({ _id: req.tenantId }).sort({ createdAt: -1 });
  res.json({ success: true, data });
});

const createOrganization = asyncHandler(async (req, res) => {
  res.status(403).json({ success: false, code: "PROVISIONING_UNAVAILABLE", message: "Company provisioning is not available from this endpoint." });
});

const getOrganization = asyncHandler(async (req, res) => {
  if (req.params.id && String(req.params.id) !== String(req.tenantId)) return res.status(404).json({ success: false, message: "Organization not found" });
  const data = await Organization.findById(req.tenantId);
  if (!data) return res.status(404).json({ success: false, message: "Organization not found" });
  res.json({ success: true, data });
});

const updateOrganization = asyncHandler(async (req, res) => {
  if (req.params.id && String(req.params.id) !== String(req.tenantId)) return res.status(404).json({ success: false, message: "Organization not found" });
  const patch = safePatch(req.body);
  const before = await Organization.findById(req.tenantId).lean();
  if (!before) return res.status(404).json({ success: false, message: "Organization not found" });
  const nextName = patch.name !== undefined ? String(patch.name).trim() : before.name;
  if (!nextName) return res.status(400).json({ message: "Validation failed", errors: [{ field: "name", message: "Organization name is required" }] });
  const data = await Organization.findOneAndUpdate({ _id: req.tenantId }, { $set: patch }, { new: true, runValidators: true });
  if (!data) return res.status(404).json({ success: false, message: "Organization not found" });
  await audit({ organization: req.tenantId, actor: req.user._id, action: "update", entityType: "Organization", entityId: data._id, before, after: data.toObject(), req });
  res.json({ success: true, message: "Organization updated", data });
});

const deleteOrganization = asyncHandler(async (req, res) => {
  res.status(405).json({ success: false, code: "ORGANIZATION_DELETION_UNAVAILABLE", message: "Organization deletion requires a controlled data-retention workflow." });
});

module.exports = {
  listOrganizations,
  createOrganization,
  getOrganization,
  updateOrganization,
  deleteOrganization
};
