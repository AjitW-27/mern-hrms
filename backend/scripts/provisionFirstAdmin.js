require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const Organization = require("../models/organizationModel");
const Role = require("../models/roleModel");
const User = require("../models/userModel");

const provision = async () => {
  if (process.env.ALLOW_FIRST_ADMIN_PROVISIONING !== "true") {
    throw new Error("FIRST_ADMIN_PROVISIONING_NOT_ENABLED");
  }
  if (!process.env.MONGO_URI) throw new Error("MISSING_MONGO_URI");

  const email = String(process.env.FIRST_ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.FIRST_ADMIN_PASSWORD || "");
  const name = String(process.env.FIRST_ADMIN_NAME || "Primary Administrator").trim();
  const mobileNo = String(process.env.FIRST_ADMIN_MOBILE || "0000000000").trim();

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("INVALID_FIRST_ADMIN_EMAIL");
  if (password.length < 12) throw new Error("FIRST_ADMIN_PASSWORD_TOO_SHORT");

  await mongoose.connect(process.env.MONGO_URI);

  const existing = await User.findOne({
    role: { $in: ["superadmin", "super_admin"] },
  }).select("_id");
  if (existing) throw new Error("FIRST_ADMIN_ALREADY_EXISTS");

  let organization = await Organization.findOne({ code: process.env.FIRST_ADMIN_ORGANIZATION_CODE || "ENT-HRMS" });
  if (!organization) {
    organization = await Organization.create({
      name: process.env.FIRST_ADMIN_ORGANIZATION_NAME || "Enterprise HRMS",
      code: process.env.FIRST_ADMIN_ORGANIZATION_CODE || "ENT-HRMS",
      industry: "Technology",
      timezone: "Asia/Kolkata",
      isActive: true,
    });
  }

  await Role.findOneAndUpdate(
    { code: "superadmin" },
    {
      $setOnInsert: {
        name: "superadmin",
        code: "superadmin",
        description: "Full system control",
        permissions: {},
        level: 1,
        isSystemRole: true,
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  await User.create({
    name,
    email,
    password,
    mobileNo,
    role: "superadmin",
    organization: organization._id,
    membershipStatus: "active",
    isActive: true,
    emailVerified: true,
  });

  console.log("First administrator provisioned.");
};

provision()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
