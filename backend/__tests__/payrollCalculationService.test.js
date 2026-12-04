const { calculateMonthlyPayroll, componentAmount, toMinor } = require("../services/payrollCalculationService");

describe("payroll calculation service", () => {
  test("uses integer minor units for deterministic money rounding", () => {
    expect(toMinor(0.1) + toMinor(0.2)).toBe(30);
    const payroll = calculateMonthlyPayroll({ salary: { basic: 1000.1, hra: 0.2 } });
    expect(payroll.grossSalary).toBe(1000.3);
  });

  test("does not apply statutory deductions until a reviewed rule is explicitly enabled", () => {
    const base = calculateMonthlyPayroll({ salary: { basic: 10000 } });
    const configured = calculateMonthlyPayroll({ salary: { basic: 10000 }, statutoryRules: [{ enabled: true, percentage: 12, basis: "basic" }] });
    expect(base.totalDeductions).toBe(0);
    expect(configured.totalDeductions).toBe(1200);
  });

  test("validates component percentages rather than evaluating arbitrary expressions", () => {
    expect(() => componentAmount({ enabled: true, percentage: -1 }, { basic: 100, gross: 100 })).toThrow(/non-negative/i);
  });
});
