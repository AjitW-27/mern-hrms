const { getDefaultRolePermissions, flattenPermissions } = require("../config/accessControl");
const Settings = require("../models/settingModel");
const { authorize, permit, clearRbacCache } = require("../middleware/authMiddleware");

const response = () => {
  const result = { statusCode: 200, body: null };
  result.status = jest.fn((code) => {
    result.statusCode = code;
    return result;
  });
  result.json = jest.fn((body) => {
    result.body = body;
    return result;
  });
  return result;
};

afterEach(() => {
  jest.restoreAllMocks();
  clearRbacCache();
});

describe("access control defaults", () => {
  test("admin receives full access", () => {
    const permissions = getDefaultRolePermissions("admin");
    expect(permissions.users.create).toBe(true);
    expect(permissions.payroll.delete).toBe(true);
  });

  test("employee can read self-service modules without admin rights", () => {
    const permissions = getDefaultRolePermissions("employee");
    expect(permissions.leave.create).toBe(true);
    expect(permissions.users.delete).toBe(false);
  });

  test("permissions can be flattened for UI matrices", () => {
    const flat = flattenPermissions(getDefaultRolePermissions("hr"));
    expect(flat).toContain("employees:create");
    expect(flat).toContain("reports:export");
  });

  test("explicit route roles remain enforced while configurable RBAC is disabled", async () => {
    jest.spyOn(Settings, "findOne").mockResolvedValue({ rbacEnabled: false });
    const req = { user: { role: "employee" }, method: "POST", baseUrl: "/api/employees", path: "/" };
    const res = response();
    const next = jest.fn();

    await authorize("admin", "hr")(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
    expect(res.body.message).toMatch(/not authorized/i);
  });

  test("an explicitly allowed role continues when configurable RBAC is disabled", async () => {
    jest.spyOn(Settings, "findOne").mockResolvedValue({ rbacEnabled: false });
    const req = { user: { role: "hr" }, method: "POST", baseUrl: "/api/employees", path: "/" };
    const res = response();
    const next = jest.fn();

    await authorize("admin", "hr")(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test("explicit permissions remain enforced when configurable RBAC is disabled", async () => {
    jest.spyOn(Settings, "findOne").mockResolvedValue({ rbacEnabled: false, rbacModeInitialized: true });
    const res = response(); const next = jest.fn();
    await permit("payroll", "delete")({ user: { role: "employee" } }, res, next);
    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });
});
