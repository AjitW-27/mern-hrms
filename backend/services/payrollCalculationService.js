const toMinor = (value) => Math.round(Number(value || 0) * 100);
const fromMinor = (value) => Number((Number(value || 0) / 100).toFixed(2));

const componentAmount = (component, context) => {
  if (!component?.enabled) return 0;
  const fixed = component.amount !== undefined ? toMinor(component.amount) : null;
  if (fixed !== null) return fixed;
  const rate = Number(component.percentage);
  if (!Number.isFinite(rate) || rate < 0) throw Object.assign(new Error("Payroll component percentage must be a non-negative number."), { statusCode: 400 });
  const basis = component.basis === "gross" ? context.gross : context.basic;
  const cappedBasis = Number.isFinite(Number(component.cap)) ? Math.min(basis, toMinor(component.cap)) : basis;
  return Math.round((cappedBasis * rate) / 100);
};

// Rules are intentionally data-driven. No Indian statutory rate, ceiling, or
// eligibility assumption is embedded here; an organization must configure and
// activate a reviewed effective rule before it affects payroll.
const calculateStatutoryDeductions = ({ basic, gross, rules = [] }) =>
  rules.reduce((total, rule) => total + componentAmount(rule, { basic, gross }), 0);

const calculateMonthlyPayroll = ({ salary = {}, lopDays = 0, payableDays = 26, statutoryRules = [] }) => {
  const earnings = {
    basicSalary: toMinor(salary.basic),
    hra: toMinor(salary.hra),
    da: toMinor(salary.da),
    ta: toMinor(salary.ta),
    otherAllowances: toMinor(salary.otherAllowances),
    bonus: toMinor(salary.bonus),
    overtimePay: toMinor(salary.overtimePay),
    incentives: toMinor(salary.incentives),
  };
  const gross = Object.values(earnings).reduce((sum, value) => sum + value, 0);
  const safePayableDays = Number(payableDays) > 0 ? Number(payableDays) : 26;
  const deductions = {
    pf: 0,
    esi: 0,
    tds: toMinor(salary.tds),
    lopDeduction: Math.round((earnings.basicSalary / safePayableDays) * Math.max(0, Number(lopDays) || 0)),
    loan: toMinor(salary.loan),
    otherDeductions: toMinor(salary.otherDeductions),
  };
  const statutoryDeductions = calculateStatutoryDeductions({ basic: earnings.basicSalary, gross, rules: statutoryRules });
  deductions.otherDeductions += statutoryDeductions;
  const totalDeductions = Object.values(deductions).reduce((sum, value) => sum + value, 0);
  return {
    earnings: Object.fromEntries(Object.entries(earnings).map(([key, value]) => [key, fromMinor(value)])),
    deductions: Object.fromEntries(Object.entries(deductions).map(([key, value]) => [key, fromMinor(value)])),
    grossSalary: fromMinor(gross),
    totalDeductions: fromMinor(totalDeductions),
    netSalary: fromMinor(gross - totalDeductions),
  };
};

module.exports = { toMinor, fromMinor, componentAmount, calculateStatutoryDeductions, calculateMonthlyPayroll };
