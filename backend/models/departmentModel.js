const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
// tenantId will be added by plugin
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", index: true },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    head: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
    },

    description: {
      type: String,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

departmentSchema.plugin(require('../middleware/tenantIsolation.plugin'));
module.exports = mongoose.model("Department", departmentSchema);
