# Module test report

| Test area | Status | Evidence |
|---|---|---|
| Frontend unit/source tests | PASS | 11/11 `npm test` tests pass. |
| Frontend production build | PASS | `npm run build` completed successfully. |
| Backend Jest | PASS | 72 tests in 13 suites pass; existing configuration skips 33 tests. |
| Browser-authenticated module workflows | NOT TESTED | Browser automation unavailable. |
| Isolated Mongo integration runner | NOT TESTED | Requires `HRMS_TEST_MONGOD_BINARY`. |
| Asset CRUD | PARTIAL | Existing API workflow test plus source review; assignment-history UI is not browser-tested. |
| Performance CRUD | PARTIAL | Existing isolated workflow coverage, unavailable locally; cycles/KPIs absent. |
| Leave approval/balance | PARTIAL | Unit coverage verifies authorization and single deduction; calendars/multi-stage policy not verified. |
| RBAC navigation/direct URL | PARTIAL | Source implementation and build verified; role-session browser matrix not available. |
