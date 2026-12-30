require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const Organization = require("../models/organizationModel");
const Employee = require("../models/employeeModel");
const User = require("../models/userModel");
const bootstrap = require("./bootstrap");

const testPassword = process.env.TEST_ROLE_PASSWORD || "LocalTest!Password42";

async function run() {
  if (process.env.NODE_ENV === "production") throw new Error("Test-role seed is disabled in production.");

  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/hrms_db";
  if (/mongodb(?:\+srv)?:\/\/[^/]*(?:mongodb\.net|azure\.com)/i.test(uri)) {
    throw new Error("Test-role seed is restricted to local MongoDB.");
  }

  await mongoose.connect(uri);
  await bootstrap();

  const organization = await Organization.findOne();
  if (!organization) throw new Error("No local organization found.");

  const accounts = [
    ["Admin", "admin.test@local.test", "admin", "EMP-TEST-ADMIN", "Administration"],
    ["HR", "hr.test@local.test", "hr", "EMP-TEST-HR", "Human Resources"],
    ["Manager", "manager.test@local.test", "manager", "EMP-TEST-MANAGER", "Engineering"],
    ["Employee", "employee.test@local.test", "employee", "EMP-TEST-EMPLOYEE", "Engineering"],
  ];

  let managerEmployee = null;
  for (const [name, email, role, employeeId, department] of accounts) {
    let employee = await Employee.findOne({ $or: [{ email }, { employeeId }] });
    if (employee) {
      employee.email = email;
      employee.fullName = `Test ${name}`;
      employee.department = department;
      employee.designation = `Test ${role}`;
      employee.role = role;
      employee.tenantId = String(organization._id);
      await employee.save();
    }
    if (!employee) {
      employee = await Employee.create({
        fullName: `Test ${name}`,
        email,
        mobileNo: "9000000999",
        employeeId,
        department,
        designation: `Test ${role}`,
        role,
        reportsTo: role === "employee" && managerEmployee ? managerEmployee._id : undefined,
        joiningDate: new Date(),
        employmentType: "Full-time",
        employmentStatus: "Active",
        workLocation: "Office",
        tenantId: String(organization._id),
        leaveBalance: { sick: 12, casual: 12, earned: 15, unpaid: 0 },
      });
    } else if (!employee.tenantId) {
      employee.tenantId = String(organization._id);
      await employee.save();
    }

    if (role === "manager") managerEmployee = employee;

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: `Test ${name}`,
        email,
        password: testPassword,
        mobileNo: "9000000999",
        department,
        role,
        organization: organization._id,
        employeeRef: employee._id,
        membershipStatus: "active",
        isActive: true,
      });
    } else {
      user.organization = organization._id;
      user.employeeRef = employee._id;
      user.membershipStatus = "active";
      user.isActive = true;
      user.role = role;
      await user.save();
    }

    if (!employee.userId) {
      employee.userId = user._id;
      await employee.save();
    }
  }

  console.log("Four local test-role accounts and linked employee profiles are ready.");
}

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
