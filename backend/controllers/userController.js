const User = require("../models/userModel");
const Role = require("../models/roleModel");
const Employee = require("../models/employeeModel");
const asyncHandler = require("../utils/asyncHandler");

const safeSelect = "-password -refreshToken -refreshTokenVersion -resetPasswordToken -emailVerificationToken -twoFactorSecret";

const normalizeRole = (value) => String(value || "employee").trim().toLowerCase().replace(/\s+/g, "_");

const validateAssignedRole = async (value) => {
  const roleCode = normalizeRole(value);
  const role = await Role.findOne({ $or: [{ code: roleCode }, { name: roleCode }] }).select("code name isActive").lean();
  if (role && role.isActive === false) {
    const error = new Error("Cannot assign an inactive role");
    error.statusCode = 400;
    throw error;
  }
  if (!role && !["superadmin", "admin", "hr", "manager", "employee"].includes(roleCode)) {
    const error = new Error("Selected role does not exist");
    error.statusCode = 400;
    throw error;
  }
  return roleCode;
};

const listUsers = asyncHandler(async (req, res) => {
  const { role, isActive, search, page = 1, limit = 20 } = req.query;
  const filter = { organization: req.tenantId };
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === "true";
  if (search) filter.$or = [
    { name: { $regex: search, $options: "i" } },
    { email: { $regex: search, $options: "i" } },
    { mobileNo: { $regex: search, $options: "i" } }
  ];

  const [data, total] = await Promise.all([
    User.find(filter).select(safeSelect).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit)),
    User.countDocuments(filter)
  ]);

  res.json({ success: true, data, total, page: Number(page), totalPages: Math.ceil(total / limit) });
});

const createUser = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.role = await validateAssignedRole(payload.role);
  const user = await User.create(payload);
  res.status(201).json({ success: true, message: "User created", data: user });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, organization: req.tenantId }).select(safeSelect).populate("organization");
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  res.json({ success: true, data: user });
});

// Only ordinary profile fields can be edited here. Membership, credentials,
// status, role and employee relationships need their own authorized workflows.
const updateUser = asyncHandler(async (req, res) => {
  const allowed = ["name", "mobileNo", "designation", "department"];
  const keys = Object.keys(req.body || {});
  if (!keys.length || keys.some((key) => !allowed.includes(key))) {
    return res.status(400).json({ success: false, message: "Only name, mobile number, designation and department can be updated here." });
  }
  if (keys.some((key) => typeof req.body[key] !== "string" || req.body[key].length > 200 || (["name", "mobileNo"].includes(key) && !req.body[key].trim()))) {
    return res.status(400).json({ success: false, message: "Provide valid profile fields." });
  }
  if (String(req.user._id) === String(req.params.id)) return res.status(403).json({ success: false, message: "Use your profile settings to update your own account." });
  const patch = Object.fromEntries(keys.map((key) => [key, req.body[key].trim()]));
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, organization: req.tenantId, role: { $in: ["employee", "manager"] } },
    { $set: patch }, { new: true, runValidators: true }
  ).select(safeSelect);
  if (!user) return res.status(404).json({ success: false, message: "User not found or cannot be managed through this action" });
  res.json({ success: true, message: "User updated", data: user });
});

const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.user._id) === String(req.params.id)) return res.status(403).json({ success: false, message: "You cannot deactivate your own account." });
  const user = await User.findOneAndUpdate({ _id: req.params.id, organization: req.tenantId, role: { $nin: ["superadmin", "super_admin", "platform_super_admin", "platform_support_admin", "platform_billing_admin"] } }, { $set: { isActive: false, refreshToken: null }, $inc: { refreshTokenVersion: 1 } }, { new: true }).select(safeSelect);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  res.json({ success: true, message: "User deactivated", data: user });
});

const assignRole = asyncHandler(async (req, res) => {
  const role = await validateAssignedRole(req.body.role);
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true }).select(safeSelect);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  res.json({ success: true, message: "Role assigned", data: user });
});

const adminResetPassword = asyncHandler(async (req, res) => {
  const newPassword = req.body.password;
  if (typeof newPassword !== "string" || newPassword.length < 12) return res.status(400).json({ success: false, message: "Provide a password of at least 12 characters." });
  if (String(req.user._id) === String(req.params.id)) return res.status(403).json({ success: false, message: "Use the change-password action for your own account." });
  const user = await User.findOne({ _id: req.params.id, organization: req.tenantId }).select("+password +refreshTokenVersion");
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  if (["admin", "hr", "superadmin", "super_admin", "platform_super_admin", "platform_support_admin", "platform_billing_admin"].includes(String(user.role || "").toLowerCase())) return res.status(403).json({ success: false, message: "This account cannot be reset through this action." });
  user.password = newPassword;
  user.refreshToken = null;
  user.refreshTokenVersion = (user.refreshTokenVersion || 0) + 1;
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();

  res.json({ success: true, message: "Password reset" });
});

module.exports = {
  listUsers,
  createUser,
  getUser,
  updateUser,
  deleteUser,
  assignRole,
  adminResetPassword,
  linkEmployee: asyncHandler(async (req, res) => {
    const role = req.userRole || String(req.user?.role?.code || req.user?.role || "").toLowerCase();
    if (!["admin", "hr", "superadmin", "super_admin"].includes(role)) return res.status(403).json({ success: false, message: "Only HR or administrators can link employee profiles" });
    const employeeId = req.body.employeeRef;
    if (!/^[a-f0-9]{24}$/i.test(String(employeeId || ""))) return res.status(400).json({ success: false, message: "Select a valid employee record" });
    const [user, employee] = await Promise.all([User.findById(req.params.id), Employee.findById(employeeId)]);
    if (!user || !employee) return res.status(404).json({ success: false, message: "User or employee not found" });
    if (user.employeeRef && String(user.employeeRef) !== String(employee._id)) return res.status(409).json({ success: false, message: "This user is already linked to another employee. Review the existing link first." });
    if (employee.userId && String(employee.userId) !== String(user._id)) return res.status(409).json({ success: false, message: "This employee is already linked to another user" });
    const owner = await User.findOne({ employeeRef: employee._id, _id: { $ne: user._id } }).select("_id");
    if (owner) return res.status(409).json({ success: false, message: "Another user already references this employee" });
    const claimed = await Employee.updateOne({ _id: employee._id, $or: [{ userId: null }, { userId: user._id }] }, { $set: { userId: user._id } });
    if (!claimed.matchedCount) return res.status(409).json({ success: false, message: "Employee link changed. Refresh and retry." });
    await User.updateOne({ _id: user._id }, { $set: { employeeRef: employee._id } });
    return res.json({ success: true, message: "Employee profile linked", data: { userId: user._id, employeeRef: employee._id } });
  }),
};
