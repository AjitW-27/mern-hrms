// The existing user record represents one company membership. Never accept a
// tenant identifier from headers, request bodies, or query parameters.
const mongoose = require("mongoose");
const Organization = require("../models/organizationModel");
const requireTenant = async (req, res, next) => {
  const organization = req.user?.organization?._id || req.user?.organization;
  if (!organization || !mongoose.isValidObjectId(organization) || req.user?.membershipStatus === "suspended") {
    return res.status(403).json({ success: false, code: "TENANT_MEMBERSHIP_REQUIRED", message: "Your account is not assigned to an organization. Contact an administrator." });
  }
  try {
    const active = await Organization.exists({ _id: organization, isActive: { $ne: false } });
    if (!active) return res.status(403).json({ success: false, code: "TENANT_MEMBERSHIP_REQUIRED", message: "Your organization membership is unavailable. Contact an administrator." });
    req.tenantId = organization;
    return next();
  } catch (error) { return next(error); }
};

module.exports = { requireTenant };
