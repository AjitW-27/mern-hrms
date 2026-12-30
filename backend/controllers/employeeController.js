const Employee = require("../models/employeeModel");
const User = require("../models/userModel");
const Role = require("../models/roleModel");
const { createNotification } = require("../utils/notificationHelper");
const { sendEmail } = require("../utils/emailService");
const crypto = require("crypto");
const Asset = require("../models/assetModel");
const asyncHandler = require("../utils/asyncHandler");

const privilegedRoles = new Set(["superadmin", "super_admin", "admin", "hr"]);
const roleFor = (user) => String(user?.role?.code || user?.role?.name || user?.role || "employee").toLowerCase();

const assertReportingManager = async ({ employeeId, reportsTo, tenantId }) => {
    if (!reportsTo) return;
    if (employeeId && String(employeeId) === String(reportsTo)) {
        throw Object.assign(new Error("An employee cannot report to themselves."), { statusCode: 400 });
    }

    const manager = await Employee.findOne({ _id: reportsTo, tenantId }).select("_id reportsTo isActive").lean();
    if (!manager || !manager.isActive) {
        throw Object.assign(new Error("Reporting manager must be an active employee."), { statusCode: 400 });
    }

    // Follow the proposed manager chain. If it reaches the employee being
    // saved, accepting the change would create a circular hierarchy.
    const visited = new Set();
    let current = manager;
    while (current?.reportsTo) {
        const key = String(current._id);
        if (visited.has(key)) {
            throw Object.assign(new Error("Reporting hierarchy contains a circular relationship."), { statusCode: 400 });
        }
        visited.add(key);
        if (employeeId && String(current.reportsTo) === String(employeeId)) {
            throw Object.assign(new Error("Reporting manager would create a circular hierarchy."), { statusCode: 400 });
        }
        current = await Employee.findOne({ _id: current.reportsTo, tenantId }).select("_id reportsTo").lean();
    }
};

const employeeCanAccessProfile = async (requestUser, employee) => {
    const role = roleFor(requestUser);
    if (privilegedRoles.has(role)) return { allowed: true, private: true };
    if (String(employee.userId || "") === String(requestUser?._id || "") || String(requestUser?.employeeRef || "") === String(employee._id)) {
        return { allowed: true, private: false };
    }
    if (role !== "manager") return { allowed: false, private: false };

    const manager = await Employee.findOne({ userId: requestUser._id }).select("_id").lean();
    return { allowed: Boolean(manager && String(employee.reportsTo || "") === String(manager._id)), private: false };
};

const redactEmployeePrivateFields = (employee) => {
    const data = employee.toObject ? employee.toObject() : { ...employee };
    delete data.bankDetails;
    delete data.documents;
    delete data.salary;
    delete data.email;
    delete data.mobileNo;
    delete data.alternatePhone;
    delete data.dateOfBirth;
    delete data.emergencyContact;
    delete data.address;
    delete data.permanentAddress;
    delete data.gender;
    delete data.bloodGroup;
    delete data.maritalStatus;
    delete data.nationality;
    delete data.exitDate;
    delete data.exitReason;
    delete data.biometricId;
    return data;
};

const isTransactionUnavailable = (error) =>
    /Transaction numbers are only allowed|does not support transactions|replica set|mongos/i.test(String(error?.message || ""));

const createProvisionedEmployee = async ({ employeeData, userData, assetData }) => {
    const session = await Employee.db.startSession();

    const create = async (activeSession) => {
        const options = activeSession ? { session: activeSession } : undefined;
        const [employee] = await Employee.create([employeeData], options);
        const [user] = await User.create([{ ...userData, employeeRef: employee._id }], options);
        employee.userId = user._id;
        await employee.save(options);

        let asset = null;
        if (assetData) {
            [asset] = await Asset.create([{ ...assetData, assignedTo: employee._id, status: "Assigned", assignedDate: new Date() }], options);
        }

        return { employee, user, asset };
    };

    try {
        let result;
        try {
            await session.withTransaction(async () => {
                result = await create(session);
            });
            return result;
        } catch (error) {
            if (!isTransactionUnavailable(error)) throw error;
        }

        // Standalone MongoDB cannot run transactions. Create in dependency
        // order and compensate on any failure; this preserves the existing
        // deployment compatibility without silently leaving partial accounts.
        const created = { employee: null, user: null, asset: null };
        try {
            created.employee = await Employee.create(employeeData);
            created.user = await User.create({ ...userData, employeeRef: created.employee._id });
            created.employee.userId = created.user._id;
            await created.employee.save();
            if (assetData) {
                created.asset = await Asset.create({ ...assetData, assignedTo: created.employee._id, status: "Assigned", assignedDate: new Date() });
            }
            return created;
        } catch (error) {
            await Promise.allSettled([
                created.asset?._id ? Asset.deleteOne({ _id: created.asset._id }) : null,
                created.user?._id ? User.deleteOne({ _id: created.user._id }) : null,
                created.employee?._id ? Employee.deleteOne({ _id: created.employee._id }) : null,
            ].filter(Boolean));
            throw error;
        }
    } finally {
        await session.endSession();
    }
};

// ADD EMPLOYEE
const addEmployee = asyncHandler(async (req, res) => {
    let {
        fullName, email, mobileNo, designation, role, department,
        dateOfBirth, gender, joiningDate, employmentType, employmentStatus, salary,
        bankDetails, address, emergencyContact, biometricId,
        reportsTo, workLocation, shiftTiming,
        assetGiven, assetDetails
    } = req.body;

    const exists = await Employee.findOne({ email, tenantId: req.tenantId });
    if (exists) return res.status(400).json({ success: false, message: "Employee with this email already exists" });

    // Normalize Employment Type string formatting defensively
    if (employmentType === "Full Time") employmentType = "Full-time";
    if (employmentType === "Part Time") employmentType = "Part-time";

    const normalizedRole = String(role || "employee").trim().toLowerCase().replace(/\s+/g, "_");
    const roleDoc = await Role.findOne({ $or: [{ code: normalizedRole }, { name: normalizedRole }] }).select("code name isActive").lean();
    if (!roleDoc && !["employee", "manager", "hr", "admin", "superadmin"].includes(normalizedRole)) {
        return res.status(400).json({ success: false, message: "Invalid role" });
    }
    if (roleDoc?.isActive === false) {
        return res.status(400).json({ success: false, message: "Selected role is inactive" });
    }

    const avatarPath = req.file ? `/uploads/employees/${req.file.filename}` : null;

    await assertReportingManager({ reportsTo, tenantId: req.tenantId });

    const employeeData = {
        fullName, email, mobileNo, designation, role: normalizedRole, department,
        dateOfBirth, gender, joiningDate: joiningDate || new Date(),
        employmentType: employmentType || "Full-time",
        employmentStatus: employmentStatus || "Active",
        salary, bankDetails, address, emergencyContact, biometricId,
        reportsTo: reportsTo || undefined,
        workLocation, shiftTiming,
        avatar: avatarPath,
        tenantId: req.tenantId
    };

    const tempPassword = crypto.randomBytes(24).toString("base64url");
    const userData = {
        name: fullName,
        email,
        password: tempPassword,
        mobileNo,
        department,
        role: normalizedRole,
    };

    const assetData = assetGiven && assetDetails ? assetDetails : null;
    const { employee } = await createProvisionedEmployee({ employeeData, userData, assetData });

    try {
        await sendEmail({
            to: email,
            subject: `Welcome to the Team - Your Login Credentials`,
            html: `
                <h2>Welcome aboard, ${fullName}! 🎉</h2>
                <p>Your HRMS account has been created.</p>
                <p><b>Employee ID:</b> ${employee.employeeId}</p>
                <p>Please use the secure account setup process provided by your administrator.</p>
                <p>Login: <a href="${process.env.CLIENT_URL}">${process.env.CLIENT_URL}</a></p>
            `
        });
    } catch (emailErr) {
        console.error("Welcome email error:", emailErr.message);
    }

    res.status(201).json({
        success: true,
        message: "Employee added successfully",
        data: employee
    });
});

// GET EMPLOYEES
const getEmployees = asyncHandler(async (req, res) => {
    const { search, department, role, designation, page = 1, limit = 20 } = req.query;
    const filter = { isActive: true, tenantId: req.tenantId };

    if (search) {
        filter.$or = [
            { fullName: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { employeeId: { $regex: search, $options: "i" } }
        ];
    }
    if (department) filter.department = department;
    if (role) filter.role = role;
    if (designation) filter.designation = { $regex: String(designation).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const sortField = ["fullName", "employeeId", "joiningDate"].includes(req.query.sort) ? req.query.sort : "createdAt";
    const sortDirection = req.query.sort ? (req.query.order === "desc" ? -1 : 1) : -1;

    const [total, data] = await Promise.all([
        Employee.countDocuments(filter),
        Employee.find(filter)
            .populate("reportsTo", "fullName")
            .sort({ [sortField]: sortDirection, _id: 1 })
            .skip((page - 1) * limit)
            .limit(Number(limit))
    ]);

    const roleCode = roleFor(req.user);
    const responseData = privilegedRoles.has(roleCode)
        ? data
        : data.map((employee) => redactEmployeePrivateFields(employee));

    res.json({ success: true, data: responseData, page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) });
});

const getEmployeeById = asyncHandler(async (req, res) => {
    const employee = await Employee.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });
    const access = await employeeCanAccessProfile(req.user, employee);
    if (!access.allowed) return res.status(403).json({ success: false, message: "You are not authorized to access this employee profile." });
    res.json({ success: true, data: access.private ? employee : redactEmployeePrivateFields(employee) });
});

const updateEmployee = asyncHandler(async (req, res) => {
    const employee = await Employee.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });

    const patch = { ...req.body };
    delete patch._id;
    delete patch.userId;
    delete patch.employeeId;
    delete patch.tenantId;
    delete patch.organization;
    delete patch.createdAt;
    delete patch.updatedAt;

    if (patch.role !== undefined) {
        patch.role = String(patch.role).trim().toLowerCase().replace(/\s+/g, "_");
        const roleDoc = await Role.findOne({ $or: [{ code: patch.role }, { name: patch.role }] }).select("code name isActive").lean();
        if (!roleDoc && !["employee", "manager", "hr", "admin", "superadmin"].includes(patch.role)) {
            return res.status(400).json({ success: false, message: "Invalid role" });
        }
        if (roleDoc?.isActive === false) return res.status(400).json({ success: false, message: "Selected role is inactive" });
    }

    if (patch.reportsTo !== undefined) {
        await assertReportingManager({ employeeId: employee._id, reportsTo: patch.reportsTo || null, tenantId: req.tenantId });
    }

    Object.assign(employee, patch);
    await employee.save();

    if (employee.userId) {
        const userPatch = {};
        if (patch.fullName !== undefined) userPatch.name = patch.fullName;
        if (patch.email !== undefined) userPatch.email = patch.email;
        if (patch.mobileNo !== undefined) userPatch.mobileNo = patch.mobileNo;
        if (patch.department !== undefined) userPatch.department = patch.department;
        if (patch.role !== undefined) userPatch.role = patch.role;
        if (patch.isActive !== undefined) userPatch.isActive = patch.isActive;
        if (Object.keys(userPatch).length) await User.findByIdAndUpdate(employee.userId, userPatch, { runValidators: true });
    }

    res.json({ success: true, data: employee });
});

const deleteEmployee = asyncHandler(async (req, res) => {
    const employee = await Employee.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });
    employee.isActive = false;
    await employee.save();
    res.json({ success: true, message: "Employee deactivated" });
});

const updateLeaveBalance = asyncHandler(async (req, res) => {
    const employee = await Employee.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });

    employee.leaveBalance = {
        ...(employee.leaveBalance || {}),
        ...(req.body.leaveBalance || req.body)
    };
    await employee.save();
    res.json({ success: true, data: employee });
});

const getEmployeeStats = asyncHandler(async (req, res) => {
    const tenantFilter = { tenantId: req.tenantId };
    const total = await Employee.countDocuments(tenantFilter);
    const active = await Employee.countDocuments({ ...tenantFilter, isActive: true });
    const inactive = total - active;

    const [byDept, byType, recentJoiners] = await Promise.all([
        Employee.aggregate([{ $match: tenantFilter }, { $group: { _id: "$department", count: { $sum: 1 } } }]),
        Employee.aggregate([{ $match: tenantFilter }, { $group: { _id: "$employmentType", count: { $sum: 1 } } }]),
        Employee.find({ ...tenantFilter, isActive: true }).sort({ joiningDate: -1 }).limit(5).select("fullName department designation joiningDate avatar")
    ]);

    res.json({
        success: true,
        data: { total, active, inactive, byDepartment: byDept, byEmploymentType: byType, recentJoiners }
    });
});

const bulkImportEmployees = asyncHandler(async (req, res) => {
    const employees = req.body.employees;
    if (!Array.isArray(employees) || employees.length === 0) {
        return res.status(400).json({ success: false, message: "employees array is required" });
    }

    const results = { success: [], failed: [] };

    for (const emp of employees) {
        try {
            const existing = await Employee.findOne({ email: emp.email, tenantId: req.tenantId });
            if (existing) {
                results.failed.push({ email: emp.email, reason: "Email already exists" });
                continue;
            }
            const created = await Employee.create({ ...emp, tenantId: req.tenantId });
            results.success.push(created.employeeId);
        } catch (err) {
            results.failed.push({ email: emp.email, reason: "Employee could not be imported." });
        }
    }

    res.json({
        success: true,
        message: `Imported ${results.success.length} employees. ${results.failed.length} failed.`,
        results
    });
});

module.exports = {
    addEmployee,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
    updateLeaveBalance,
    getEmployeeStats,
    bulkImportEmployees,
    getAll: getEmployees,
    createOne: addEmployee,
    updateOne: updateEmployee,
    deleteOne: deleteEmployee,
    bulkUploadEmployees: bulkImportEmployees,
    getEmployeeProfile: getEmployeeById,
    getEmployeeDocuments: asyncHandler(async (req, res) => res.json({ success: true, data: [] })),
    uploadDocument: asyncHandler(async (req, res) => res.status(501).json({ success: false, message: "Document upload is not implemented yet" })),
    _assertReportingManager: assertReportingManager,
    _redactEmployeePrivateFields: redactEmployeePrivateFields
};
