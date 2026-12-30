const mongoose = require("mongoose");

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
    legalName: { type: String, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    industry: { type: String, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    phone: { type: String, trim: true, match: /^(?:\+91[ -]?)?[6-9]\d{9}$/ },
    website: { type: String, trim: true, match: /^(https?:\/\/)?[^\s.]+\.[^\s]+$/i },
    address: { type: String, trim: true },
    timezone: { type: String, enum: ["Asia/Kolkata", "UTC", "America/New_York", "Europe/London", "Asia/Singapore"], default: "Asia/Kolkata" },
    logo: { type: String, default: null },
    settings: {
      payrollCycle: { type: String, default: "Monthly" },
      currency: { type: String, default: "INR" },
      attendanceMode: { type: String, default: "Biometric + Manual" }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Organization", organizationSchema);
