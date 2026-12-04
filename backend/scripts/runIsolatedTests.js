const { spawnSync } = require("child_process");
if (!process.env.HRMS_TEST_MONGOD_BINARY) {
  console.error("Integration tests require HRMS_TEST_MONGOD_BINARY pointing to a local mongod executable.");
  process.exit(1);
}
const jest = require.resolve("jest/bin/jest");
const result = spawnSync(process.execPath, [jest, "--runInBand", "__tests__/functionalFixes.integration.test.js", "__tests__/departmentTenant.integration.test.js"], { stdio: "inherit", env: process.env });
process.exit(result.status ?? 1);
