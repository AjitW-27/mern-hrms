jest.mock("../models/organizationModel", () => ({ exists: jest.fn().mockResolvedValue(true), findById: jest.fn(), findOneAndUpdate: jest.fn(), find: jest.fn() }));
jest.mock("../utils/audit", () => jest.fn().mockResolvedValue(null));
const express = require("express");
const request = require("supertest");
const Organization = require("../models/organizationModel");
const { requireTenant } = require("../middleware/tenantContext");
const controller = require("../controllers/organizationController");

const tenant = "507f1f77bcf86cd799439011";
const other = "507f1f77bcf86cd799439012";
const app = express();
app.use(express.json());
app.use((req, res, next) => { req.user = { _id: "user", organization: req.headers["x-test-member"] === "yes" ? tenant : null }; next(); });
app.use(requireTenant);
app.get("/organizations/:id", controller.getOrganization);
app.put("/organizations/:id", controller.updateOrganization);
app.delete("/organizations/:id", controller.deleteOrganization);
app.use((err, req, res, next) => res.status(500).json({ error: err.message }));

beforeEach(() => jest.clearAllMocks());
test("missing membership fails closed even when a client supplies an organization", async () => {
  const result = await request(app).get(`/organizations/${tenant}`).set("X-Organization-Id", tenant);
  expect(result.status).toBe(403);
  expect(result.body.code).toBe("TENANT_MEMBERSHIP_REQUIRED");
  expect(Organization.findById).not.toHaveBeenCalled();
});
test("a member cannot read or update another organization by ID", async () => {
  expect((await request(app).get(`/organizations/${other}`).set("X-Test-Member", "yes")).status).toBe(404);
  expect((await request(app).put(`/organizations/${other}`).set("X-Test-Member", "yes").send({ name: "changed" })).status).toBe(404);
  expect(Organization.findById).not.toHaveBeenCalled();
  expect(Organization.findOneAndUpdate).not.toHaveBeenCalled();
});
test("updates target the authenticated organization and ignore privileged fields", async () => {
  Organization.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue({ _id: tenant }) });
  Organization.findOneAndUpdate.mockResolvedValue({ _id: tenant, toObject: () => ({ _id: tenant, name: "Updated" }) });
  const result = await request(app).put(`/organizations/${tenant}`).set("X-Test-Member", "yes").send({ name: "Updated", code: "STOLEN", owner: other });
  expect(result.status).toBe(200);
  expect(Organization.findOneAndUpdate).toHaveBeenCalledWith({ _id: tenant }, { $set: { name: "Updated" } }, expect.objectContaining({ runValidators: true }));
});
test("ordinary organization deletion is unavailable", async () => {
  const result = await request(app).delete(`/organizations/${tenant}`).set("X-Test-Member", "yes");
  expect(result.status).toBe(405);
});
