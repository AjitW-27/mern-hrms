const mongoose = require("mongoose");

const assetSchema = new mongoose.Schema({
    assetName: { type: String, required: true }, // e.g., MacBook Pro
    assetId: { type: String, required: true, unique: true }, // Serial Number / Tag

    // New Fields added based on requirement
    category: { type: String, enum: ["IT", "Non-IT"], default: "IT" },
    type: { type: String, enum: ["Serialized", "Consumable"], default: "Serialized" },
    brand: { type: String },
    model: { type: String },
    condition: { type: String, enum: ["New", "Good", "Fair", "Poor"], default: "New" },
    ownership: { type: String, enum: ["Company Owned", "Leased/Rented"], default: "Company Owned" },

    // Assignment tracking
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "Employee" }, // Linked to Employee
    assignedDate: { type: Date },
    returnDate: { type: Date },
    status: { type: String, enum: ["Available", "Assigned", "Under Maintenance"], default: "Available" },
    history: [{
        employee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee" },
        action: { type: String, enum: ["assigned", "returned", "updated"], required: true },
        actionAt: { type: Date, default: Date.now },
        actionBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        condition: { type: String, enum: ["New", "Good", "Fair", "Poor"] },
        notes: { type: String, trim: true, maxlength: 2000 }
    }]
}, { timestamps: true });

assetSchema.plugin(require('../middleware/tenantIsolation.plugin'));
module.exports = mongoose.model("Asset", assetSchema);
