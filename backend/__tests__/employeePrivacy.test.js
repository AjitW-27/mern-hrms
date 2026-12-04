jest.mock("../models/employeeModel", () => ({
  findById: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  db: { startSession: jest.fn() },
}));
jest.mock("../models/userModel", () => ({}));
jest.mock("../models/roleModel", () => ({}));
jest.mock("../models/assetModel", () => ({}));
jest.mock("../utils/emailService", () => ({ sendEmail: jest.fn() }));

const Employee = require("../models/employeeModel");
const { _assertReportingManager, _redactEmployeePrivateFields } = require("../controllers/employeeController");

const query = (value) => ({ select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(value) });

afterEach(() => jest.clearAllMocks());

describe("employee privacy and reporting hierarchy safeguards", () => {
  test("removes private HR and statutory fields from a manager-safe profile", () => {
    const visible = _redactEmployeePrivateFields({
      _id: "employee", fullName: "Employee", bankDetails: { accountNumber: "private" }, documents: { pan: "private" },
      salary: { basic: 1 }, dateOfBirth: new Date(), emergencyContact: { phone: "private" }, address: { city: "private" }, biometricId: "private",
    });
    expect(visible).toEqual({ _id: "employee", fullName: "Employee" });
  });

  test("rejects self-reporting before any database hierarchy lookup", async () => {
    await expect(_assertReportingManager({ employeeId: "same", reportsTo: "same" })).rejects.toMatchObject({ statusCode: 400 });
    expect(Employee.findById).not.toHaveBeenCalled();
  });

  test("rejects a circular manager assignment", async () => {
    Employee.findById
      .mockReturnValueOnce(query({ _id: "manager", reportsTo: "employee", isActive: true }));
    await expect(_assertReportingManager({ employeeId: "employee", reportsTo: "manager" })).rejects.toMatchObject({ statusCode: 400 });
  });
});
