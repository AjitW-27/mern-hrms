require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const Organization = require("../models/organizationModel");
const Employee = require("../models/employeeModel");
const Project = require("../models/projectModel");
const Attendance = require("../models/attendanceModel");
const Leave = require("../models/leaveModule");
const bootstrap = require("./bootstrap");

const demoEmployees = [
  ["Aarav Sharma", "aarav.sharma@demo.local", "EMP-DEMO-001", "Engineering", "Software Engineer"],
  ["Diya Patel", "diya.patel@demo.local", "EMP-DEMO-002", "Engineering", "QA Engineer"],
  ["Vivaan Singh", "vivaan.singh@demo.local", "EMP-DEMO-003", "Human Resources", "HR Executive"],
  ["Anaya Reddy", "anaya.reddy@demo.local", "EMP-DEMO-004", "Finance", "Accountant"],
  ["Kabir Khan", "kabir.khan@demo.local", "EMP-DEMO-005", "Sales", "Sales Executive"],
  ["Myra Verma", "myra.verma@demo.local", "EMP-DEMO-006", "Marketing", "Marketing Executive"],
  ["Arjun Nair", "arjun.nair@demo.local", "EMP-DEMO-007", "Operations", "Operations Analyst"],
  ["Saanvi Iyer", "saanvi.iyer@demo.local", "EMP-DEMO-008", "Engineering", "Frontend Developer"],
  ["Reyansh Joshi", "reyansh.joshi@demo.local", "EMP-DEMO-009", "Engineering", "Backend Developer"],
  ["Isha Mehta", "isha.mehta@demo.local", "EMP-DEMO-010", "Finance", "Finance Analyst"],
];

async function run() {
  if (process.env.NODE_ENV === "production") throw new Error("Demo seed is disabled when NODE_ENV=production.");
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/hrms_db";
  if (/mongodb(?:\+srv)?:\/\/[^/]*(?:mongodb\.net|azure\.com)/i.test(uri)) {
    throw new Error("Demo seed is restricted to local MongoDB.");
  }

  await mongoose.connect(uri);
  await bootstrap();

  const organization = await Organization.findOne();
  if (!organization) throw new Error("No local organization found.");
  const tenantId = String(organization._id);

  const employees = [];
  for (let index = 0; index < demoEmployees.length; index += 1) {
    const [fullName, email, employeeId, department, designation] = demoEmployees[index];
    const employee = await Employee.findOneAndUpdate(
      { email, tenantId },
      {
        $setOnInsert: {
          fullName,
          email,
          mobileNo: `900000${String(index + 1).padStart(4, "0")}`,
          employeeId,
          department,
          designation,
          role: index === 0 ? "manager" : "employee",
          employmentType: "Full-time",
          employmentStatus: "Active",
          workLocation: "Office",
          tenantId,
          isActive: true,
          leaveBalance: { sick: 12, casual: 12, earned: 15, unpaid: 0 },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    employees.push(employee);
  }

  const projects = [
    ["HRMS Core", "DEMO-HRMS", "Ajit HRMS", "In Progress", "High"],
    ["Payroll Automation", "DEMO-PAYROLL", "Internal", "Not Started", "Medium"],
    ["People Analytics", "DEMO-ANALYTICS", "Internal", "On Hold", "Low"],
  ];
  for (let index = 0; index < projects.length; index += 1) {
    const [name, code, client, status, priority] = projects[index];
    await Project.findOneAndUpdate(
      { code },
      {
        $setOnInsert: {
          name,
          code,
          client,
          description: "Local/demo project created for HRMS testing.",
          status,
          priority,
          progress: index === 0 ? 45 : index === 1 ? 10 : 25,
          budget: 500000 + index * 100000,
          isActive: true,
          tenantId,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  const today = new Date();
  for (let dayOffset = 0; dayOffset < 5; dayOffset += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - dayOffset);
    const dateKey = date.toISOString().slice(0, 10);
    for (let index = 0; index < employees.length; index += 1) {
      const status = dayOffset === 0 && index === 2 ? "Late" : dayOffset === 3 && index === 5 ? "Absent" : "Present";
      const checkedOut = status !== "Absent" && index % 4 !== 0;
      await Attendance.findOneAndUpdate(
        { employeeId: employees[index]._id, date: dateKey },
        {
          $set: {
            status,
            checkIn: status === "Absent" ? "-" : "09:15 AM",
            checkOut: checkedOut ? "06:10 PM" : "-",
            punchSource: "Manual",
            tenantId,
          },
          $setOnInsert: {
            employeeId: employees[index]._id,
            date: dateKey,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
  }

  const leaveSpecs = [
    ["casual", -2, 1, "pending"],
    ["sick", 7, 2, "approved"],
    ["earned", 15, 3, "rejected"],
  ];
  for (let index = 0; index < leaveSpecs.length; index += 1) {
    const [leaveType, startOffset, duration, status] = leaveSpecs[index];
    const from = new Date(today);
    from.setDate(today.getDate() + startOffset);
    const to = new Date(from);
    to.setDate(from.getDate() + duration);
    const reason = `Local demo ${status} leave request`;
    const exists = await Leave.findOne({ employee: employees[index]._id, leaveType, reason, status });
    if (!exists) {
      await Leave.create({
        employee: employees[index]._id,
        leaveType,
        fromDate: from,
        toDate: to,
        reason,
        status,
        totalDays: duration + 1,
      });
    }
  }

  console.log("Local demo seed completed without deleting existing data.");
}

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
