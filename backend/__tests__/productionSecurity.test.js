const User = require("../models/userModel");
const { registerUser } = require("../controllers/authController");
const safeRequestPath = require("../utils/safeRequestPath");
const express = require("express");
const request = require("supertest");

const response = () => { const res = {}; res.status = jest.fn(() => res); res.json = jest.fn(() => res); return res; };
afterEach(() => jest.restoreAllMocks());

test.each(["admin", "HR", "manager", "superadmin"])("public registration rejects the privileged role %s", async role => {
  jest.spyOn(User, "findOne").mockResolvedValue(null);
  const create = jest.spyOn(User, "create");
  const res = response();
  await registerUser({ body: { name: "Synthetic User", email: "user@example.invalid", password: "test-password", mobileNo: "0000000000", role } }, res);
  expect(res.status).toHaveBeenCalledWith(400);
  expect(create).not.toHaveBeenCalled();
});

test("the public registration route fails closed until verified provisioning is available", async () => {
  const app = express(); app.use(express.json()); app.use("/auth", require("../routes/authRoutes"));
  const create = jest.spyOn(User, "create");
  const result = await request(app).post("/auth/register").send({ name: "Synthetic User", email: "person@example.invalid", password: "test-password", mobileNo: "0000000000", role: "employee" });
  expect(result.status).toBe(503);
  expect(result.body.code).toBe("REGISTRATION_UNAVAILABLE");
  expect(create).not.toHaveBeenCalled();
});

test("reset and verification secrets are persisted but excluded by default", () => {
  for (const name of ["resetPasswordToken", "resetPasswordExpire", "emailVerificationToken", "emailVerificationExpire"]) {
    expect(User.schema.path(name).options.select).toBe(false);
  }
});

test.each([
  ["/api/auth/reset-password/secret?email=person", "/api/auth/reset-password/[redacted]"],
  ["/api/auth/verify-email/secret", "/api/auth/verify-email/[redacted]"],
  ["/api/employees?email=person", "/api/employees"],
])("request logs redact sensitive paths and query strings", (input, expected) => {
  expect(safeRequestPath(input)).toBe(expected);
});
