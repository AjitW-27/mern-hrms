jest.mock("../models/departmentModel", () => ({ find: jest.fn(), findOne: jest.fn(), create: jest.fn(), findOneAndUpdate: jest.fn(), findOneAndDelete: jest.fn() }));
jest.mock("../models/organizationModel", () => ({ exists: jest.fn().mockResolvedValue(true) }));
const express = require("express");
const request = require("supertest");
const Department = require("../models/departmentModel");
const controller = require("../controllers/departmentController");
const { requireTenant } = require("../middleware/tenantContext");
const tenant = "507f1f77bcf86cd799439011";
const other = "507f1f77bcf86cd799439012";
const app = express(); app.use(express.json());
app.use((req, res, next) => { req.user = { organization: req.headers["x-test-member"] === "yes" ? tenant : null }; next(); });
app.use(requireTenant);
app.get("/", controller.getDepartments); app.post("/", controller.addDepartment);
app.put("/:id", controller.updateDepartment); app.delete("/:id", controller.deleteDepartment);
app.use((err, req, res, next) => res.status(500).json({ message: err.message }));
beforeEach(() => { jest.resetAllMocks(); require("../models/organizationModel").exists.mockResolvedValue(true); });

test("missing membership cannot list records even with an organization header", async () => {
  const res = await request(app).get("/").set("X-Organization-Id", other);
  expect(res.status).toBe(403); expect(Department.find).not.toHaveBeenCalled();
});
test("listing uses membership scope and does not expose unscoped employee statistics", async () => {
  const lean = jest.fn().mockResolvedValue([{ name: "Operations" }]);
  Department.find.mockReturnValue({ select: jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ lean }) }) });
  const res = await request(app).get("/").set("X-Test-Member", "yes").query({ organization: other });
  expect(Department.find).toHaveBeenCalledWith({ organization: tenant });
  expect(res.body.data[0]).toEqual(expect.objectContaining({ count: null, members: [] }));
});
test("create ignores client ownership and rejects unverified department heads", async () => {
  Department.findOne.mockResolvedValue(null); Department.create.mockResolvedValue({ name: "HR", organization: tenant });
  expect((await request(app).post("/").set("X-Test-Member", "yes").send({ name: "HR", code: "HR", organization: other })).status).toBe(201);
  expect(Department.create).toHaveBeenCalledWith(expect.objectContaining({ organization: tenant }));
  expect((await request(app).post("/").set("X-Test-Member", "yes").send({ head: other })).status).toBe(400);
});
test("update and delete always include the authenticated tenant", async () => {
  Department.findOneAndUpdate.mockResolvedValue(null); Department.findOneAndDelete.mockResolvedValue(null);
  expect((await request(app).put(`/${other}`).set("X-Test-Member", "yes").send({ name: "X", organization: other })).status).toBe(404);
  expect(Department.findOneAndUpdate).toHaveBeenCalledWith({ _id: other, organization: tenant }, { $set: { name: "X" } }, expect.any(Object));
  expect((await request(app).delete(`/${other}`).set("X-Test-Member", "yes")).status).toBe(404);
  expect(Department.findOneAndDelete).toHaveBeenCalledWith({ _id: other, organization: tenant });
});
