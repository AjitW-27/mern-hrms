// One-time migration. Run with TENANT_ID set to the organization ObjectId.
const mongoose = require("mongoose");
require("dotenv").config();
const Role = require("../models/roleModel");

(async () => {
  if (!process.env.TENANT_ID || !mongoose.isValidObjectId(process.env.TENANT_ID)) throw new Error("TENANT_ID must be a valid organization ObjectId");
  await mongoose.connect(process.env.MONGO_URI);
  const result = await Role.updateMany({ $or: [{ organization: null }, { organization: { $exists: false } }] }, { $set: { organization: new mongoose.Types.ObjectId(process.env.TENANT_ID) } });
  console.log(`Assigned ${result.modifiedCount} existing roles to ${process.env.TENANT_ID}.`);
  await mongoose.disconnect();
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
