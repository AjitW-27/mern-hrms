const { startDisposableMongo } = require("./helpers/disposableMongo");
const mongoose = require("mongoose");
const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const Organization = require("../models/organizationModel");
const User = require("../models/userModel");
const Department = require("../models/departmentModel");

// This test never reads an application URI: it starts its own disposable
// mongod, and is enabled only when an explicit local binary is supplied.
const isolated = process.env.HRMS_TEST_MONGOD_BINARY ? describe : describe.skip;
jest.setTimeout(60000);
isolated("department isolation against an isolated MongoDB", () => {
  let mongo, orgA, orgB, tokenA, tokenB, foreign, app;
  beforeAll(async () => {
    mongo = await startDisposableMongo(mongoose);
    process.env.JWT_SECRET = "synthetic-department-test-secret";
    orgA = await Organization.create({ name: "Synthetic A", code: "SYN-A" });
    orgB = await Organization.create({ name: "Synthetic B", code: "SYN-B" });
    const a = await User.create({ name: "A Admin", email: "a@example.invalid", password: "test-password", mobileNo: "000", role: "admin", organization: orgA._id });
    const b = await User.create({ name: "B Admin", email: "b@example.invalid", password: "test-password", mobileNo: "000", role: "admin", organization: orgB._id });
    tokenA = jwt.sign({ id: String(a._id) }, process.env.JWT_SECRET);
    tokenB = jwt.sign({ id: String(b._id) }, process.env.JWT_SECRET);
    foreign = await Department.create({ organization: orgB._id, name: "Private B", code: "PRIVATE-B" });
    app = express(); app.use(express.json()); app.use("/departments", require("../routes/departmentRoutes")); app.use("/users", require("../routes/userRoutes")); app.use("/admin", require("../routes/adminRoutes")); app.use("/auth", require("../routes/authRoutes")); app.use("/rbac/roles", require("../routes/rbac/role.routes")); app.use(require("../middleware/errorMiddleware").errorHandler);
  });
  afterAll(async () => { await mongoose.disconnect(); if (mongo) await mongo.stop(); });
  test("cross-company ID access and client-supplied ownership are rejected", async () => {
    const authA = { Authorization: `Bearer ${tokenA}` };
    const list = await request(app).get("/departments").set(authA).query({ organization: String(orgB._id) });
    expect(list.status).toBe(200); expect(list.body.data).toHaveLength(0);
    expect((await request(app).put(`/departments/${foreign._id}`).set(authA).send({ name: "Stolen" })).status).toBe(404);
    expect((await request(app).delete(`/departments/${foreign._id}`).set(authA)).status).toBe(404);
    const created = await request(app).post("/departments").set(authA).send({ name: "Private A", code: "PRIVATE-A", organization: String(orgB._id) });
    expect(created.status).toBe(201); expect(String((await Department.findById(created.body.data._id)).organization)).toBe(String(orgA._id));
    const listB = await request(app).get("/departments").set("Authorization", `Bearer ${tokenB}`);
    expect(listB.body.data.map(x => x.name)).toEqual(["Private B"]);
    expect((await Department.findById(foreign._id)).name).toBe("Private B");
  });
  test("an account referencing a nonexistent organization fails closed", async () => {
    const orphan = await User.create({ name: "Orphan", email: "orphan@example.invalid", password: "test-password", mobileNo: "000", role: "admin", organization: new mongoose.Types.ObjectId() });
    const token = jwt.sign({ id: String(orphan._id) }, process.env.JWT_SECRET);
    expect((await request(app).get("/departments").set("Authorization", `Bearer ${token}`)).status).toBe(403);
  });
  test("user listing and direct retrieval are scoped across all three read routes", async () => {
    const authA = { Authorization: `Bearer ${tokenA}` };
    for (const route of ["/users", "/admin/users", "/auth/users"]) {
      const result = await request(app).get(route).set(authA).query({ organization: String(orgB._id) });
      expect(result.status).toBe(200);
      expect(result.body.data.map(user => user.email)).toEqual(["a@example.invalid"]);
      expect(result.body.total).toBe(1);
    }
    const b = await User.findOne({ email: "b@example.invalid" });
    expect((await request(app).get(`/users/${b._id}`).set(authA)).status).toBe(404);
  });
  test("status toggle cannot target another organization or the caller and revokes refresh state", async () => {
    const a = await User.findOne({ email: "a@example.invalid" });
    const b = await User.findOne({ email: "b@example.invalid" });
    const authA = { Authorization: `Bearer ${tokenA}` };
    expect((await request(app).put(`/auth/users/${b._id}/toggle-status`).set(authA)).status).toBe(404);
    expect((await request(app).put(`/auth/users/${a._id}/toggle-status`).set(authA)).status).toBe(403);
    const employee = await User.create({ name: "A employee", email: "employee-a@example.invalid", password: "test-password", mobileNo: "000", role: "employee", organization: orgA._id, refreshToken: "synthetic-refresh", refreshTokenVersion: 4 });
    expect((await request(app).put(`/auth/users/${employee._id}/toggle-status`).set(authA)).status).toBe(200);
    const saved = await User.findById(employee._id).select("+refreshToken +refreshTokenVersion");
    expect(saved.isActive).toBe(false); expect(saved.refreshToken).toBeNull(); expect(saved.refreshTokenVersion).toBe(5);
    const employeeToken = jwt.sign({ id: String(employee._id) }, process.env.JWT_SECRET);
    expect((await request(app).get("/departments").set("Authorization", `Bearer ${employeeToken}`)).status).toBe(403);
  });
  test("administrator password reset is tenant-scoped and never returns a password", async () => {
    const authA = { Authorization: `Bearer ${tokenA}` };
    const admin = await User.findOne({ email: "a@example.invalid" });
    const b = await User.findOne({ email: "b@example.invalid" });
    const employee = await User.findOne({ email: "employee-a@example.invalid" });
    const password = "SyntheticPassword!42";
    expect((await request(app).post(`/users/${admin._id}/reset-password`).set(authA).send({ password })).status).toBe(403);
    expect((await request(app).post(`/users/${b._id}/reset-password`).set(authA).send({ password })).status).toBe(404);
    const result = await request(app).post(`/users/${employee._id}/reset-password`).set(authA).send({ password });
    expect(result.status).toBe(200); expect(JSON.stringify(result.body)).not.toContain(password);
    const saved = await User.findById(employee._id).select("+password +refreshToken +refreshTokenVersion");
    expect(await saved.comparePassword(password)).toBe(true); expect(saved.refreshToken).toBeNull(); expect(saved.refreshTokenVersion).toBe(6);
  });
  test("both user deactivation endpoints reject cross-company targets and self-deactivation", async () => {
    const a = await User.findOne({ email: "a@example.invalid" });
    const b = await User.findOne({ email: "b@example.invalid" });
    for (const route of ["/users", "/admin/users"]) {
      expect((await request(app).delete(`${route}/${b._id}`).set("Authorization", `Bearer ${tokenA}`)).status).toBe(404);
      expect((await request(app).delete(`${route}/${a._id}`).set("Authorization", `Bearer ${tokenA}`)).status).toBe(403);
    }
    expect((await User.findById(b._id)).isActive).toBe(true);
  });
  test("both user profile update routes enforce tenant and field boundaries", async () => {
    const auth = { Authorization: `Bearer ${tokenA}` };
    const foreignUser = await User.findOne({ email: "b@example.invalid" });
    const employee = await User.findOne({ email: "employee-a@example.invalid" });
    const admin = await User.findOne({ email: "a@example.invalid" });
    const hr = await User.create({ name: "A HR", email: "hr-a@example.invalid", password: "test-password", mobileNo: "000", role: "hr", organization: orgA._id });
    const hrToken = jwt.sign({ id: String(hr._id) }, process.env.JWT_SECRET);
    for (const base of ["/users", "/admin/users"]) {
      expect((await request(app).put(`${base}/${foreignUser._id}`).set(auth).send({ name: "Stolen" })).status).toBe(404);
      expect((await request(app).put(`${base}/${admin._id}`).set(auth).send({ name: "Self" })).status).toBe(403);
      expect((await request(app).put(`${base}/${employee._id}`).set(auth).send({ name: "Changed", role: "superadmin" })).status).toBe(400);
      expect((await request(app).put(`${base}/${employee._id}`).set(auth).send({ organization: String(orgB._id) })).status).toBe(400);
      expect((await request(app).put(`${base}/${employee._id}`).set("Authorization", `Bearer ${hrToken}`).send({ name: "Changed" })).status).toBe(403);
      const result = await request(app).put(`${base}/${employee._id}`).set(auth).send({ name: " Updated Employee ", mobileNo: "123" });
      expect(result.status).toBe(200); expect(result.body.data.name).toBe("Updated Employee"); expect(result.body.data.password).toBeUndefined();
    }
    const saved = await User.findById(employee._id);
    expect(String(saved.organization)).toBe(String(orgA._id)); expect(saved.role).toBe("employee");
    expect((await User.findById(foreignUser._id)).name).toBe("B Admin");
  });
  test("unsafe user and global role administration paths fail closed", async () => {
    const b = await User.findOne({ email: "b@example.invalid" });
    const auth = { Authorization: `Bearer ${tokenA}` };
    const attempts = [
      ["post", "/users"], ["patch", `/users/${b._id}/role`], ["put", `/users/${b._id}/employee`],
      ["post", "/admin/users"], ["patch", `/admin/users/${b._id}/role`],
      ["get", "/admin/roles"], ["post", "/admin/roles"], ["put", `/admin/roles/${b._id}`], ["patch", `/admin/roles/${b._id}/status`], ["delete", `/admin/roles/${b._id}`],
      ["get", "/rbac/roles"], ["post", "/rbac/roles"], ["put", `/rbac/roles/${b._id}`], ["patch", `/rbac/roles/${b._id}/permissions`], ["delete", `/rbac/roles/${b._id}`]
    ];
    for (const [method, url] of attempts) expect((await request(app)[method](url).set(auth).send({ organization: String(orgB._id), role: "superadmin" })).status).toBe(503);
    expect((await User.findById(b._id)).role).toBe("admin");
  });
  test("suspended memberships and disabled organizations are rejected", async () => {
    const user = await User.create({ name: "Suspended", email: "suspended@example.invalid", password: "test-password", mobileNo: "000", role: "admin", organization: orgA._id, membershipStatus: "suspended" });
    const token = jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET);
    expect((await request(app).get("/departments").set("Authorization", `Bearer ${token}`)).status).toBe(403);
    await Organization.updateOne({ _id: orgB._id }, { $set: { isActive: false } });
    expect((await request(app).get("/departments").set("Authorization", `Bearer ${tokenB}`)).status).toBe(403);
  });
});
