export const VALIDATION_MESSAGES = {
  required: "This field is required.", email: "Please enter a valid email address.", phone: "Please enter a valid phone number.",
  password: "Password must meet the required criteria.", confirmPassword: "Passwords do not match.", number: "Please enter a valid number.",
  positive: "Please enter a positive value.", date: "Please select a valid date.", select: "Please select an option.",
};
const blank = (value) => value === undefined || value === null || String(value).trim() === "";
export function validateValue(value, rules = {}, values = {}) {
  if (rules.required && blank(value)) return rules.requiredMessage || VALIDATION_MESSAGES.required;
  if (blank(value)) return "";
  const text = String(value).trim();
  if (rules.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return rules.emailMessage || VALIDATION_MESSAGES.email;
  if (rules.phone && !/^\+?[\d\s().-]{7,20}$/.test(text)) return rules.phoneMessage || VALIDATION_MESSAGES.phone;
  if (rules.password && !/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(text)) return rules.passwordMessage || VALIDATION_MESSAGES.password;
  if (rules.confirmPassword && text !== String(values[rules.confirmPassword] ?? "")) return rules.confirmPasswordMessage || VALIDATION_MESSAGES.confirmPassword;
  if (rules.minLength && text.length < rules.minLength) return rules.minLengthMessage || `Please enter at least ${rules.minLength} characters.`;
  if (rules.maxLength && text.length > rules.maxLength) return rules.maxLengthMessage || `Please enter no more than ${rules.maxLength} characters.`;
  if (rules.number && !Number.isFinite(Number(value))) return rules.numberMessage || VALIDATION_MESSAGES.number;
  if (rules.positive && (!Number.isFinite(Number(value)) || Number(value) <= 0)) return rules.positiveMessage || VALIDATION_MESSAGES.positive;
  if (rules.date && Number.isNaN(new Date(value).getTime())) return rules.dateMessage || VALIDATION_MESSAGES.date;
  if (rules.options && !rules.options.some((option) => String(option?.value ?? option) === String(value))) return rules.selectMessage || VALIDATION_MESSAGES.select;
  return "";
}
export function validateForm(fields = [], values = {}) {
  return Object.fromEntries(fields.map((field) => [field.name, validateValue(values[field.name], { required: field.required, email: field.type === "email" || field.email, phone: field.phone, number: field.type === "number" || field.number, positive: field.positive, date: ["date", "datetime-local"].includes(field.type) || field.date, minLength: field.minLength, maxLength: field.maxLength, options: field.options, ...field.validation }, values)]).filter(([, message]) => message));
}
export function getServerFieldErrors(error) {
  const source = error?.response?.data?.errors || error?.response?.data?.fieldErrors || {};
  return typeof source === "object" && !Array.isArray(source) ? source : {};
}
