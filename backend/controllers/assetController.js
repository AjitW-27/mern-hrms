const Asset = require("../models/assetModel");
const Employee = require("../models/employeeModel");

const publicError = (res, status, message) => res.status(status).json({ success: false, message });
const assignmentHistory = ({ employeeId, action, req, condition, notes }) => ({
    ...(employeeId ? { employee: employeeId } : {}), action, actionBy: req.user?._id,
    ...(condition ? { condition } : {}), ...(notes ? { notes } : {})
});

const verifyEmployee = async (employeeId) => {
    if (!employeeId) return null;
    const employee = await Employee.findOne({ _id: employeeId, isActive: true }).select("_id").lean();
    if (!employee) throw Object.assign(new Error("Assigned employee was not found or is inactive."), { statusCode: 400 });
    return employee;
};

// 1. Add New Asset (Admin/HR Only)
const addAsset = async (req, res) => {
    try {
        const { assetName, assetId, type } = req.body;

        if (!assetName || !assetId || !type) {
            return res.status(400).json({ message: "Asset Name, ID, and Type are required" });
        }

        const fields = Object.fromEntries(Object.entries(req.body).filter(([key]) => !["_id", "__v", "createdAt", "updatedAt", "history"].includes(key) && Asset.schema.path(key)));
        await verifyEmployee(fields.assignedTo);
        const assigned = Boolean(fields.assignedTo);
        const newAsset = new Asset({ ...fields, assetName, assetId, type, status: assigned ? "Assigned" : (req.body.status || "Available"), ...(assigned ? { assignedDate: new Date(), history: [assignmentHistory({ employeeId: fields.assignedTo, action: "assigned", req, condition: fields.condition, notes: req.body.assignmentNotes })] } : {}) });

        await newAsset.save();
        res.status(201).json({ message: "Asset added successfully", data: newAsset });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "Asset ID must be unique" });
        }
        res.status(500).json({ success: false, message: "Asset could not be added." });
    }
};

// 2. Get All Assets (Admin/HR Only)
const getAssets = async (req, res) => {
    try {
        // Populate uses employeeId to show which employee holds this asset
        const assets = await Asset.find().populate("assignedTo", "fullName email department");
        res.status(200).json(assets);
    } catch (error) {
        res.status(500).json({ success: false, message: "Assets could not be retrieved." });
    }
};

// 3. Assign / Return Asset
const assignAsset = async (req, res) => {
    try {
        const { id } = req.params;
        const { employeeId, status } = req.body; // status can be "Assigned" or "Available" (for return)

        const asset = await Asset.findById(id);
        if (!asset) {
            return res.status(404).json({ message: "Asset not found" });
        }

        if (status === "Assigned") {
            if (!employeeId) return res.status(400).json({ message: "Employee ID is required to assign" });
            await verifyEmployee(employeeId);
            asset.assignedTo = employeeId;
            asset.status = "Assigned";
            asset.assignedDate = new Date();
            asset.returnDate = null;
            asset.history.push(assignmentHistory({ employeeId, action: "assigned", req, condition: asset.condition, notes: req.body.notes }));
        } else if (status === "Available") {
            const previousEmployee = asset.assignedTo;
            if (!previousEmployee) return publicError(res, 400, "Only an assigned asset can be returned.");
            asset.assignedTo = null;
            asset.status = "Available";
            asset.returnDate = new Date();
            asset.history.push(assignmentHistory({ employeeId: previousEmployee, action: "returned", req, condition: req.body.condition || asset.condition, notes: req.body.notes }));
        } else {
            return res.status(400).json({ message: "Invalid status update" });
        }

        await asset.save();
        res.status(200).json({ message: `Asset ${status} successfully`, data: asset });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : "Unable to update asset." });
    }
};

const updateAsset = async (req, res) => {
    try {
        const asset = await Asset.findById(req.params.id);
        if (!asset) return res.status(404).json({ success: false, message: "Asset not found" });
        const fields = Object.fromEntries(Object.entries(req.body).filter(([key]) => !["_id", "__v", "createdAt", "updatedAt", "history", "assignedDate", "returnDate"].includes(key) && Asset.schema.path(key)));
        if (fields.assignedTo !== undefined && String(fields.assignedTo || "") !== String(asset.assignedTo || "")) {
            const previousEmployee = asset.assignedTo;
            if (fields.assignedTo) {
                await verifyEmployee(fields.assignedTo);
                fields.status = "Assigned";
                fields.assignedDate = new Date();
                fields.returnDate = null;
                asset.history.push(assignmentHistory({ employeeId: fields.assignedTo, action: "assigned", req, condition: fields.condition || asset.condition, notes: req.body.notes }));
            } else if (previousEmployee) {
                fields.status = "Available";
                fields.returnDate = new Date();
                asset.history.push(assignmentHistory({ employeeId: previousEmployee, action: "returned", req, condition: fields.condition || asset.condition, notes: req.body.notes }));
            }
        }
        Object.assign(asset, fields);
        asset.history.push(assignmentHistory({ action: "updated", req, condition: asset.condition, notes: req.body.notes }));
        await asset.save();
        res.json({ success: true, message: "Asset updated", data: asset });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : "Unable to update asset." });
    }
};

const deleteAsset = async (req, res) => {
    try {
        const asset = await Asset.findByIdAndDelete(req.params.id);
        if (!asset) return res.status(404).json({ success: false, message: "Asset not found" });
        res.json({ success: true, message: "Asset deleted" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Unable to delete asset." });
    }
};

module.exports = { addAsset, getAssets, assignAsset, updateAsset, deleteAsset };
