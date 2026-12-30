require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const Organization = require("../models/organizationModel");
const Branch = require("../models/enterpriseModels").Branch;
const Department = require("../models/departmentModel");
const Role = require("../models/roleModel");
const User = require("../models/userModel");
const Employee = require("../models/employeeModel");
const Project = require("../models/projectModel");
const Attendance = require("../models/attendanceModel");
const Leave = require("../models/leaveModule");
const Payroll = require("../models/payrollModel");
const Asset = require("../models/assetModel");
const Expense = require("../models/expenseModel");
const Onboarding = require("../models/onboardingModel");
const Training = require("../models/trainingModel");
const Performance = require("../models/performanceModel");
const Goal = require("../models/goalModel");
const { Conversation, Message, Meeting } = require("../models/communicationModel");
const { Announcement, Holiday } = require("../models/otherModel");
const Settings = require("../models/settingModel");
const { Shift, LeavePolicy } = require("../models/enterpriseModels");
const { buildAccess } = require("../config/accessControl");

const testPassword = process.env.TEST_ROLE_PASSWORD;

const fakeNames = [
  ["Alice Example", "alice.example@example.com"],
  ["Bob Example", "bob.example@example.com"],
  ["Carol Example", "carol.example@example.com"],
  ["David Example", "david.example@example.com"],
  ["Emma Example", "emma.example@example.com"],
  ["Frank Example", "frank.example@example.com"],
  ["Grace Example", "grace.example@example.com"],
  ["Henry Example", "henry.example@example.com"],
  ["Ivy Example", "ivy.example@example.com"],
  ["Jack Example", "jack.example@example.com"],
  ["Kara Example", "kara.example@example.com"],
  ["Liam Example", "liam.example@example.com"],
  ["Mia Example", "mia.example@example.com"],
  ["Noah Example", "noah.example@example.com"],
  ["Olivia Example", "olivia.example@example.com"],
];

const monthParts = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type) => parts.find((item) => item.type === type)?.value;
  return { year: get("year"), month: get("month"), day: get("day") };
};

const kolkataDate = (date) => {
  const { year, month, day } = monthParts(date);
  return `${year}-${month}-${day}`;
};

async function run() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("All-demo seed is disabled in production.");
  }
  if (!testPassword || testPassword.length < 12) {
    throw new Error("Set TEST_ROLE_PASSWORD in backend/.env to a local password of at least 12 characters.");
  }

  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/hrms_db";
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error("MONGO_URI is invalid.");
  }
  if (!["localhost", "127.0.0.1", "::1"].includes(parsed.hostname)) {
    throw new Error("All-demo seed is restricted to a local database.");
  }
  if (!parsed.pathname || parsed.pathname === "/") {
    throw new Error("All-demo seed requires an explicit database name.");
  }

  await mongoose.connect(uri);

  const preferredCode = String(process.env.DEMO_ORGANIZATION_CODE || "").trim().toUpperCase();
  let organization = preferredCode
    ? await Organization.findOne({ code: preferredCode })
    : await Organization.findOne({ code: { $nin: ["DEMO-HRMS"] } }).sort({ createdAt: 1 });
  if (!organization) organization = await Organization.findOne({ code: "ENT-HRMS" });
  if (!organization) organization = await Organization.findOne({ code: "DEMO-HRMS" });
  if (!organization) {
    organization = await Organization.create({
      name: "Example Demo HRMS",
      legalName: "Example Demo HRMS Private Limited",
      code: "DEMO-HRMS",
      industry: "Technology",
      email: "organization@example.com",
      phone: "+91-9000000000",
      address: "Example City",
      timezone: "Asia/Kolkata",
    });
  }
  const organizationId = organization._id;
  const tenantId = String(organizationId);

  const locations = [];
  for (let index = 1; index <= 3; index += 1) {
    const code = `${organization.code}-LOC-${index}`;
    let location = await Branch.findOne({ organization: organizationId, code });
    if (!location) {
      location = await Branch.create({
        organization: organizationId,
        name: `Example Location ${index}`,
        code,
        city: ["Mumbai", "Pune", "Bengaluru"][index - 1],
        state: "Example State",
        country: "India",
        timezone: "Asia/Kolkata",
      });
    }
    locations.push(location);
  }

  const departmentSpecs = [
    ["Engineering", `${organization.code}-ENG`],
    ["Human Resources", `${organization.code}-HR`],
    ["Finance", `${organization.code}-FIN`],
    ["Sales", `${organization.code}-SALES`],
    ["Operations", `${organization.code}-OPS`],
  ];
  const departments = [];
  for (const [name, code] of departmentSpecs) {
    let department = await Department.findOne({ $or: [{ organization: organizationId, code }, { name }] });
    if (department) {
      department.organization = organizationId;
      department.tenantId = tenantId;
      department.code = code;
      await department.save();
    }
    if (!department) {
      department = await Department.create({
        organization: organizationId,
        tenantId,
        name,
        code,
        description: "Example demo department",
        isActive: true,
        status: "active",
      });
    }
    departments.push(department);
  }

  const roleSpecs = [
    ["superadmin", "Super Admin", 1],
    ["admin", "Admin", 2],
    ["hr", "HR", 10],
    ["manager", "Manager", 20],
    ["employee", "Employee", 30],
  ];
  const roles = {};
  for (const [code, name, level] of roleSpecs) {
    roles[code] = await Role.findOneAndUpdate(
      { organization: organizationId, $or: [{ code: code.toUpperCase() }, { name }] },
      {
        $setOnInsert: {
          organization: organizationId,
          name: name.toLowerCase(),
          code: code.toUpperCase(),
          description: `Example ${name} role`,
          permissions: buildAccess(code === "admin" || code === "superadmin" ? { full: true } : code === "hr" ? { hr: true } : code === "manager" ? { manager: true } : code === "employee" ? { employee: true } : {}),
          isSystemRole: ["superadmin", "admin", "hr", "manager", "employee"].includes(code),
          isActive: true,
          level,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  let existingOrgEmployees = await Employee.countDocuments({ tenantId });
  let existingNeeded = 15 - existingOrgEmployees;
  const employees = await Employee.find({ tenantId }).limit(15);

  for (let index = 0; index < Math.max(0, existingNeeded); index += 1) {
    const [fullName, email] = fakeNames[index];
    const employeeId = `${organization.code}-EMP-${String(index + 1).padStart(4, "0")}`;
    let employee = await Employee.findOne({ email });
    if (!employee) {
      employee = await Employee.findOne({ tenantId, employeeId });
    }
    if (!employee) {
      const department = departments[index % departments.length];
      const location = locations[index % locations.length];
      employee = await Employee.create({
        tenantId,
        fullName,
        email,
        mobileNo: `900000${String(index + 100).padStart(4, "0")}`,
        employeeId,
        department: department.name,
        designation: index === 0 ? "Engineering Manager" : ["Engineer", "Analyst", "Executive"][index % 3],
        role: index === 0 ? "manager" : "employee",
        location: location._id,
        workLocation: index % 4 === 0 ? "Hybrid" : "Office",
        employmentType: "Full-time",
        employmentStatus: "Active",
        isActive: true,
        dateOfBirth: new Date(1990 + (index % 10), (index * 2) % 12, ((index * 3) % 27) + 1),
        leaveBalance: { sick: 12, casual: 12, earned: 15, unpaid: 0 },
      });
    }
    employees.push(employee);
  }

  const uniqueEmployees = [];
  const seenEmployees = new Set();
  for (const employee of employees) {
    if (employee && !seenEmployees.has(String(employee._id))) {
      seenEmployees.add(String(employee._id));
      uniqueEmployees.push(employee);
    }
  }

  for (let index = 0; index < uniqueEmployees.length; index += 1) {
    const employee = uniqueEmployees[index];
    if (index < 5) {
      const now = new Date();
      const birthdayOffset = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index + 1);
      employee.dateOfBirth = new Date(1990 + (index % 10), birthdayOffset.getMonth(), birthdayOffset.getDate());
      await employee.save();
    } else if (!employee.dateOfBirth) {
      employee.dateOfBirth = new Date(1990 + (index % 10), (index * 2) % 12, ((index * 3) % 27) + 1);
      await employee.save();
    }
  }

  const manager = uniqueEmployees.find((employee) => employee.role === "manager") || uniqueEmployees[0];
  for (const employee of uniqueEmployees) {
    if (!employee.reportsTo && employee._id.toString() !== manager._id.toString()) {
      employee.reportsTo = manager._id;
      await employee.save();
    }
  }

  const accountSpecs = [
    ["Test Admin", "admin@example.com", "admin", "EMP-TEST-ADMIN"],
    ["Test HR", "hr@example.com", "hr", "EMP-TEST-HR"],
    ["Test Manager", "manager@example.com", "manager", "EMP-TEST-MANAGER"],
    ["Test Employee", "employee@example.com", "employee", "EMP-TEST-EMPLOYEE"],
  ];
  const testUsers = {};
  for (let index = 0; index < accountSpecs.length; index += 1) {
    const [name, email, role, employeeId] = accountSpecs[index];
    let employee = await Employee.findOne({ tenantId, employeeId });
    if (!employee) {
      const existing = uniqueEmployees[index];
      if (existing) {
        employee = existing;
        if (!employee.employeeId) employee.employeeId = employeeId;
        employee.role = role;
        employee.department = departments[index % departments.length].name;
        await employee.save();
      }
    }
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name,
        email,
        password: testPassword,
        mobileNo: `900000${String(2000 + index).padStart(4, "0")}`,
        role,
        organization: organizationId,
        membershipStatus: "active",
        department: employee?.department || departments[index % departments.length].name,
        employeeRef: employee?._id,
        isActive: true,
      });
      if (employee && !employee.userId) {
        employee.userId = user._id;
        await employee.save();
      }
    } else {
      let changed = false;
      if (!user.organization) { user.organization = organizationId; changed = true; }
      if (!user.employeeRef && employee) { user.employeeRef = employee._id; changed = true; }
      if (changed) await user.save();
    }
    testUsers[role] = user;
  }

  for (let index = 1; index <= 3; index += 1) {
    await Announcement.findOneAndUpdate(
      { organization: organizationId, title: `Example Announcement ${index}` },
      {
        $setOnInsert: {
          organization: organizationId,
          title: `Example Announcement ${index}`,
          message: `This is example announcement ${index} for local testing only.`,
          audience: "All",
          priority: ["Low", "Normal", "High"][index - 1],
          publishDate: new Date(),
          isActive: true,
          postedBy: testUsers.admin?._id,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  for (let index = 1; index <= 5; index += 1) {
    const date = new Date();
    date.setDate(date.getDate() + index * 7);
    await Holiday.findOneAndUpdate(
      { organization: organizationId, name: `Example Holiday ${index}` },
      {
        $setOnInsert: {
          organization: organizationId,
          name: `Example Holiday ${index}`,
          date,
          year: date.getFullYear(),
          type: index <= 4 ? "Public" : "Optional",
          description: "Example local holiday",
          isActive: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  await Settings.findOneAndUpdate(
    { organization: organizationId },
    {
      $setOnInsert: {
        organization: organizationId,
        companyName: "Example Demo HRMS",
        supportEmail: "admin@example.com",
        emailNotifications: false,
        payrollAlerts: false,
        rbacEnabled: true,
        rbacModeInitialized: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const projects = [
    ["Example HRMS Upgrade", `${organization.code}-PRJ-001`, "Example Client 1"],
    ["Example Payroll Portal", `${organization.code}-PRJ-002`, "Example Client 2"],
    ["Example People Analytics", `${organization.code}-PRJ-003`, "Example Client 3"],
    ["Example Mobile App", `${organization.code}-PRJ-004`, "Example Client 4"],
    ["Example Support Portal", `${organization.code}-PRJ-005`, "Example Client 5"],
  ];
  for (let index = 0; index < projects.length; index += 1) {
    const [name, code, client] = projects[index];
    await Project.findOneAndUpdate(
      { organization: organizationId, code },
      {
        $setOnInsert: {
          organization: organizationId,
          tenantId,
          name,
          code,
          client,
          description: "Example local project",
          status: ["In Progress", "Not Started", "In Progress", "On Hold", "Completed"][index],
          priority: ["High", "Medium", "High", "Low", "Medium"][index],
          progress: [45, 10, 60, 25, 100][index],
          budget: 100000 * (index + 1),
          projectManager: manager._id,
          teamMembers: uniqueEmployees.slice(0, 5).map((employee) => employee._id),
          tasks: [
            { title: `Example Task A ${index + 1}`, status: "Todo", priority: "Medium" },
            { title: `Example Task B ${index + 1}`, status: "In Progress", priority: "High" },
            { title: `Example Task C ${index + 1}`, status: "Done", priority: "Low" },
          ],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  const today = new Date();
  for (let dayOffset = 29; dayOffset >= 0; dayOffset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - dayOffset);
    const dateKey = kolkataDate(date);
    for (let employeeIndex = 0; employeeIndex < uniqueEmployees.length; employeeIndex += 1) {
      const employee = uniqueEmployees[employeeIndex];
      let status = "Present";
      if ((employeeIndex + dayOffset) % 17 === 0) status = "Absent";
      else if ((employeeIndex + dayOffset) % 11 === 0) status = "Late";
      await Attendance.findOneAndUpdate(
        { employeeId: employee._id, date: dateKey },
        {
          $set: {
            status,
            checkIn: status === "Absent" ? "-" : "09:15",
            checkOut: status === "Absent" ? "-" : "18:10",
            punchSource: "Manual",
            tenantId,
          },
          $setOnInsert: { employeeId: employee._id, date: dateKey },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
  }

  const leaveSpecs = [
    ["pending", 2, 3, "casual"],
    ["approved", -5, 2, "sick"],
    ["rejected", 7, 1, "earned"],
    ["pending", 0, 0, "casual"],
  ];
  for (let index = 0; index < leaveSpecs.length; index += 1) {
    const [status, offset, duration, leaveType] = leaveSpecs[index];
    const employee = uniqueEmployees[index % uniqueEmployees.length];
    const from = new Date(today);
    from.setDate(today.getDate() + offset);
    const to = new Date(from);
    to.setDate(from.getDate() + duration);
    await Leave.findOneAndUpdate(
      {
        employee: employee._id,
        leaveType,
        status,
        reason: `Example ${status} leave`,
        fromDate: from,
      },
      {
        $setOnInsert: {
          employee: employee._id,
          leaveType,
          status,
          fromDate: from,
          toDate: to,
          reason: `Example ${status} leave`,
          totalDays: duration + 1,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  for (let monthOffset = 1; monthOffset >= 0; monthOffset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - monthOffset, 1);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    for (let index = 0; index < uniqueEmployees.length; index += 1) {
      const employee = uniqueEmployees[index];
      const gross = 30000 + index * 1500;
      await Payroll.findOneAndUpdate(
        { employeeId: employee._id, month, year },
        {
          $set: {
            payPeriod: date.toLocaleString("en-IN", { month: "long", year: "numeric" }),
          },
          $setOnInsert: {
            employeeId: employee._id,
            month,
            year,
            earnings: { basicSalary: gross, hra: 5000, da: 1000, ta: 1000, bonus: 0 },
            deductions: { pf: 1800, esi: 300, tds: 1000, lopDeduction: 0 },
            grossSalary: gross + 7000,
            totalDeductions: 3100,
            netSalary: gross + 3900,
            status: monthOffset === 0 ? "Approved" : "Paid",
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
  }

  for (let index = 1; index <= 5; index += 1) {
    const employee = uniqueEmployees[(index - 1) % uniqueEmployees.length];
    await Asset.findOneAndUpdate(
      { assetId: `${organization.code}-ASSET-${index}` },
      {
        $setOnInsert: {
          tenantId,
          assetName: `Example Laptop ${index}`,
          assetId: `${organization.code}-ASSET-${index}`,
          category: "IT",
          type: "Serialized",
          brand: "Example",
          model: `Model-${index}`,
          condition: "Good",
          ownership: "Company Owned",
          assignedTo: employee._id,
          assignedDate: new Date(),
          status: "Assigned",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const user = testUsers.employee;
    await Expense.findOneAndUpdate(
      { tenantId, reason: `Example expense ${index}` },
      {
        $setOnInsert: {
          tenantId,
          employee: user?._id,
          amount: 1000 * index,
          category: ["Travel", "Food", "Office Supplies", "Travel", "Other"][index - 1],
          reason: `Example expense ${index}`,
          status: ["Pending", "Approved", "Rejected", "Pending", "Approved"][index - 1],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Onboarding.findOneAndUpdate(
      { employee: employee._id, templateName: `Example Onboarding ${index}` },
      {
        $setOnInsert: {
          employee: employee._id,
          templateName: `Example Onboarding ${index}`,
          stage: ["Offer", "Documentation", "IT Setup", "Orientation", "Completed"][index - 1],
          owner: "Example HR",
          notes: "Example onboarding record",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Training.findOneAndUpdate(
      { title: `Example Training ${index}` },
      {
        $setOnInsert: {
          title: `Example Training ${index}`,
          category: "Professional",
          mode: ["Online", "Offline", "Hybrid", "Online", "Offline"][index - 1],
          instructor: "Example Instructor",
          startDate: new Date(),
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          status: ["Planned", "Ongoing", "Completed", "Planned", "Ongoing"][index - 1],
          completion: [0, 40, 100, 0, 60][index - 1],
          participants: uniqueEmployees.slice(0, 5).map((item) => item.fullName),
          notes: "Example training record",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Performance.findOneAndUpdate(
      { employee: employee._id, cycle: `Example Cycle ${index}` },
      {
        $setOnInsert: {
          employee: employee._id,
          cycle: `Example Cycle ${index}`,
          reviewer: "Example Manager",
          score: [3, 4, 5, 2, 4][index - 1],
          rating: ["Good", "Very Good", "Excellent", "Improvement Needed", "Very Good"][index - 1],
          summary: "Example performance summary",
          feedback: "Example performance feedback",
          status: ["Draft", "Pending Review", "Reviewed", "Closed", "Reviewed"][index - 1],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Goal.findOneAndUpdate(
      { employee: employee._id, title: `Example Goal ${index}` },
      {
        $setOnInsert: {
          employee: employee._id,
          title: `Example Goal ${index}`,
          type: ["OKR", "KRA", "Personal", "Team", "OKR"][index - 1],
          owner: employee.fullName,
          priority: ["Medium", "High", "Low", "Critical", "Medium"][index - 1],
          progress: [20, 40, 70, 10, 100][index - 1],
          status: ["Not Started", "In Progress", "In Progress", "Blocked", "Achieved"][index - 1],
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          description: "Example goal description",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  for (let index = 1; index <= 5; index += 1) {
    const sender = testUsers.employee;
    const receiver = testUsers.admin;
    if (!sender || !receiver) continue;
    const title = `Example Conversation ${index}`;
    let conversation = await Conversation.findOne({ tenantId, title, createdBy: sender._id });
    if (!conversation) {
      conversation = await Conversation.create({
        tenantId,
        title,
        type: "direct",
        participants: [sender._id, receiver._id],
        createdBy: sender._id,
        lastMessageText: "Example local message",
        lastMessageAt: new Date(),
        lastMessageSender: sender._id,
      });
    }
    await Message.findOneAndUpdate(
      { conversation: conversation._id, sender: sender._id, text: `Example communication message ${index}` },
      {
        $setOnInsert: {
          tenantId,
          conversation: conversation._id,
          sender: sender._id,
          text: `Example communication message ${index}`,
          readBy: [receiver._id],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  for (let index = 1; index <= 3; index += 1) {
    await Shift.findOneAndUpdate(
      { organization: organizationId, code: `${organization.code}-SHIFT-${index}` },
      {
        $setOnInsert: {
          organization: organizationId,
          name: `Example Shift ${index}`,
          code: `${organization.code}-SHIFT-${index}`,
          startTime: ["09:00", "13:00", "21:00"][index - 1],
          endTime: ["18:00", "22:00", "06:00"][index - 1],
          graceMinutes: 10,
          weeklyOffDays: ["Saturday", "Sunday"],
          isActive: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  for (let index = 1; index <= 3; index += 1) {
    await LeavePolicy.findOneAndUpdate(
      { organization: organizationId, name: `Example Leave Policy ${index}` },
      {
        $setOnInsert: {
          organization: organizationId,
          name: `Example Leave Policy ${index}`,
          leaveType: ["Casual", "Sick", "Earned"][index - 1],
          annualQuota: [12, 12, 15][index - 1],
          carryForwardLimit: [0, 5, 10][index - 1],
          requiresApproval: true,
          approverRoles: ["manager", "hr", "admin"],
          isActive: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  console.log("All-demo seed completed without deleting or overwriting existing records.");
  console.log(`Organization: ${organization.name} (${organizationId})`);
  console.log(`Employees in organization: ${await Employee.countDocuments({ tenantId })}`);
}

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
