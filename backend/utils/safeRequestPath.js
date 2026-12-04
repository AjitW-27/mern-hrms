// URLs can contain password-reset tokens, verification tokens and sensitive
// query parameters. Keep useful routing information without recording them.
module.exports = function safeRequestPath(url = "") {
  return String(url).split("?")[0].replace(/(\/api\/auth\/(?:reset-password|verify-email)\/)[^/]+/i, "$1[redacted]");
};
