# Master implementation tracker

Release status: **NOT READY FOR PRODUCTION**. Work proceeds in dependency order. Status records only current evidence; older reports contain historical results. No production migration or external credential action is authorized.

Each entry specifies implementation, files, test requirements, actual results and blockers. Unstarted tasks have no files or results yet. P2/P3 depend on P0 tenant isolation unless otherwise stated.

## MIT-001 ? Verified membership

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Verified membership; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-002 ? Tenant ownership for all models

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Tenant ownership for all models; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-003 ? Tenant-scoped queries CRUD and aggregations

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Tenant-scoped queries CRUD and aggregations; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-004 ? Secure user creation editing and provisioning

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Secure user creation editing and provisioning; integrate with existing modules and enforce authorization.
- Files modified: `backend/controllers/userController.js`, `backend/routes/userRoutes.js`, `backend/routes/adminRoutes.js`, `backend/__tests__/departmentTenant.integration.test.js`.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Disposable MongoDB focused suite: 1 suite, 9 tests passed, covering both profile update routes, cross-company targets, forbidden fields and HR denial. Full backend: 14 suites passed, 1 failed; 99 tests passed, 6 failed. The failures include legacy global role and provisioning expectations blocked by the preceding security containment and an organization-field error-message expectation.
- Status: IN PROGRESS
- Remaining blockers: Secure invitation and verified provisioning, employee ownership/link validation, role administration and full regression restoration remain. Profile edits are restricted to administrators and ordinary employee/manager targets; creation and linking remain unavailable.

## MIT-005 ? Organization-specific roles and permission management

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Organization-specific roles and permission management; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-006 ? Tenant-aware permission cache

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Tenant-aware permission cache; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-007 ? Separate platform and company roles

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Separate platform and company roles; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-008 ? Access-token revocation

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Access-token revocation; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-009 ? Refresh-token security

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Refresh-token security; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-010 ? Object authorization and cross-company references

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Object authorization and cross-company references; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-011 ? Secure Socket.IO rooms and events

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Secure Socket.IO rooms and events; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-012 ? Tenant-scoped background jobs

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Tenant-scoped background jobs; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-013 ? Tenant-scoped AI tools

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Tenant-scoped AI tools; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-014 ? Tenant-scoped reports and exports

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Tenant-scoped reports and exports; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-015 ? Private document storage and retrieval

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Private document storage and retrieval; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-016 ? Two-company adversarial integration coverage

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Two-company adversarial integration coverage; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-017 ? Dry-run legacy ownership and index migration

- Module: Security
- Priority: P0
- Dependencies: Verified membership and applicable ownership boundaries
- Implementation requirements: Dry-run legacy ownership and index migration; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-018 ? Employee directory creation editing and profiles

- Module: Employees and organization
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Employee directory creation editing and profiles; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-019 ? Employee documents and private access

- Module: Employees and organization
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Employee documents and private access; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-020 ? Organization employee ID format and concurrent allocation

- Module: Employees and organization
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Organization employee ID format and concurrent allocation; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-021 ? Reporting hierarchy and department heads

- Module: Employees and organization
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Reporting hierarchy and department heads; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-022 ? Employee lifecycle and self-service

- Module: Employees and organization
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Employee lifecycle and self-service; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-023 ? Departments designations branches and locations

- Module: Employees and organization
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Departments designations branches and locations; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-024 ? Accurate employee statistics and organization settings

- Module: Employees and organization
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Accurate employee statistics and organization settings; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-025 ? Check-in checkout and regularization

- Module: Attendance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Check-in checkout and regularization; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-026 ? Shift assignments scheduling and overnight shifts

- Module: Attendance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Shift assignments scheduling and overnight shifts; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-027 ? Holidays weekly offs and overtime

- Module: Attendance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Holidays weekly offs and overtime; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-028 ? Timesheets and biometric integration

- Module: Attendance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Timesheets and biometric integration; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-029 ? Attendance reports and scoped jobs

- Module: Attendance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Attendance reports and scoped jobs; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-030 ? Configurable policies balances accrual and carry-forward

- Module: Leave
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Configurable policies balances accrual and carry-forward; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-031 ? Half-day and holiday-aware calculation

- Module: Leave
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Half-day and holiday-aware calculation; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-032 ? Manager and HR approvals and cancellation

- Module: Leave
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Manager and HR approvals and cancellation; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-033 ? Leave history and reports

- Module: Leave
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Leave history and reports; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-034 ? Salary components structures and assignments

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Salary components structures and assignments; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-035 ? Monthly payroll attendance loss of pay and overtime

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Monthly payroll attendance loss of pay and overtime; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-036 ? Arrears bonuses deductions and approvals

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Arrears bonuses deductions and approvals; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-037 ? Concurrent processing locking and financial precision

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Concurrent processing locking and financial precision; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-038 ? Payslip PDF and authorized downloads

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Payslip PDF and authorized downloads; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-039 ? Expenses reimbursements loans and advances

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Expenses reimbursements loans and advances; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-040 ? Financial reports

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Financial reports; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-041 ? Effective-dated configurable Indian statutory rules and independent review

- Module: Payroll and finance
- Priority: P1
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Effective-dated configurable Indian statutory rules and independent review; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-042 ? Job openings candidates and applications frontend

- Module: Recruitment
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Job openings candidates and applications frontend; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-043 ? Interviews feedback offers and selection

- Module: Recruitment
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Interviews feedback offers and selection; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-044 ? Candidate-to-employee conversion

- Module: Recruitment
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Candidate-to-employee conversion; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-045 ? Goals KPIs and review cycles

- Module: Performance and training
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Goals KPIs and review cycles; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-046 ? Self manager and HR assessments

- Module: Performance and training
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Self manager and HR assessments; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-047 ? Courses enrollment completion and certificates

- Module: Performance and training
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Courses enrollment completion and certificates; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-048 ? Inventory assignment return maintenance and history

- Module: Assets and lifecycle
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Inventory assignment return maintenance and history; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-049 ? Onboarding templates checklists and document verification

- Module: Assets and lifecycle
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Onboarding templates checklists and document verification; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-050 ? Resignation notice offboarding and exit interviews

- Module: Assets and lifecycle
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Resignation notice offboarding and exit interviews; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-051 ? Asset clearance access deactivation and final settlement

- Module: Assets and lifecycle
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Asset clearance access deactivation and final settlement; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-052 ? Tickets categories priority and assignment

- Module: Helpdesk
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Tickets categories priority and assignment; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-053 ? Comments private attachments history and resolution

- Module: Helpdesk
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Comments private attachments history and resolution; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-054 ? SLA configuration

- Module: Helpdesk
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: SLA configuration; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-055 ? Complete responsive branded layouts and working controls

- Module: UI and localization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Complete responsive branded layouts and working controls; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-056 ? Load Inter and Noto Sans Devanagari

- Module: UI and localization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Load Inter and Noto Sans Devanagari; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-057 ? English Hindi Marathi framework translations and persistence

- Module: UI and localization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: English Hindi Marathi framework translations and persistence; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-058 ? Locale-aware dates numbers and currency

- Module: UI and localization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Locale-aware dates numbers and currency; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-059 ? Company branding and employee ID formats

- Module: Customization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Company branding and employee ID formats; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-060 ? Organization working hours policies approvals and custom fields

- Module: Customization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Organization working hours policies approvals and custom fields; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-061 ? Notification preferences and enabled modules

- Module: Customization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Notification preferences and enabled modules; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-062 ? Backend module entitlement and permission enforcement

- Module: Customization
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Backend module entitlement and permission enforcement; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-063 ? Role-specific real-data dashboards and KPIs

- Module: Dashboards
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Role-specific real-data dashboards and KPIs; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-064 ? Date department branch filters and drill-downs

- Module: Dashboards
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Date department branch filters and drill-downs; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-065 ? Tenant-safe exports loading empty and error states

- Module: Dashboards
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Tenant-safe exports loading empty and error states; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-066 ? Conversation history creation deletion and streaming

- Module: Ajit AI
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Conversation history creation deletion and streaming; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-067 ? Provider configuration and secure errors

- Module: Ajit AI
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Provider configuration and secure errors; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-068 ? Role and tenant-aware read tools

- Module: Ajit AI
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Role and tenant-aware read tools; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-069 ? Confirmed write actions and prohibit automated employment decisions

- Module: Ajit AI
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Confirmed write actions and prohibit automated employment decisions; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-070 ? Provider error and local security tests

- Module: Ajit AI
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Provider error and local security tests; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-071 ? Separate platform portal and dashboard after tenant security

- Module: Platform
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Separate platform portal and dashboard after tenant security; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-072 ? Company activation suspension and usage management

- Module: Platform
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Company activation suspension and usage management; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-073 ? Platform support audit and settings

- Module: Platform
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Platform support audit and settings; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-074 ? Secure company registration verification and provisioning

- Module: Platform
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Secure company registration verification and provisioning; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-075 ? Initial owner role and company setup wizard

- Module: Platform
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Initial owner role and company setup wizard; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-076 ? Configurable plans limits modules AI usage and trial

- Module: Subscriptions and billing
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Configurable plans limits modules AI usage and trial; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-077 ? Subscription lifecycle and backend entitlements

- Module: Subscriptions and billing
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Subscription lifecycle and backend entitlements; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-078 ? Payment provider abstraction and Razorpay sandbox checkout

- Module: Subscriptions and billing
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Payment provider abstraction and Razorpay sandbox checkout; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-079 ? Verified idempotent webhooks reconciliation and failed payments

- Module: Subscriptions and billing
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Verified idempotent webhooks reconciliation and failed payments; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-080 ? Plan changes cancellation and payment history

- Module: Subscriptions and billing
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Plan changes cancellation and payment history; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-081 ? Invoices PDF and configurable tax settings

- Module: Subscriptions and billing
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Invoices PDF and configurable tax settings; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-082 ? Home features solutions pricing and about

- Module: Public website
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Home features solutions pricing and about; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-083 ? Contact and demo secure workflows

- Module: Public website
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Contact and demo secure workflows; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-084 ? Login and company registration entry points

- Module: Public website
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Login and company registration entry points; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-085 ? Owner-reviewed privacy and terms drafts

- Module: Public website
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Owner-reviewed privacy and terms drafts; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-086 ? Authentication authorization input validation and rate limiting

- Module: Security remediation
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Authentication authorization input validation and rate limiting; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-087 ? CORS headers uploads sensitive data and logging

- Module: Security remediation
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: CORS headers uploads sensitive data and logging; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-088 ? Dependency vulnerabilities and session security

- Module: Security remediation
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Dependency vulnerabilities and session security; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-089 ? Owner-approved credential rotation and Git untracking procedure

- Module: Security remediation
- Priority: P2
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Owner-approved credential rotation and Git untracking procedure; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-090 ? Unit integration authorization and employee workflow tests

- Module: Quality and performance
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Unit integration authorization and employee workflow tests; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-091 ? Payroll calculation and concurrency tests

- Module: Quality and performance
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Payroll calculation and concurrency tests; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-092 ? Subscription payment sandbox and AI security tests

- Module: Quality and performance
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Subscription payment sandbox and AI security tests; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-093 ? Browser end-to-end responsive and accessibility tests

- Module: Quality and performance
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Browser end-to-end responsive and accessibility tests; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-094 ? Measure and optimize bundles images routes tables and rendering

- Module: Quality and performance
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Measure and optimize bundles images routes tables and rendering; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-095 ? Measure and optimize indexes queries API sockets and jobs

- Module: Quality and performance
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Measure and optimize indexes queries API sockets and jobs; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-096 ? Resolve frontend lint warnings

- Module: Quality and performance
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Resolve frontend lint warnings; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-097 ? Environment documentation Docker and CI

- Module: Deployment
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Environment documentation Docker and CI; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-098 ? Health readiness secure production settings and monitoring

- Module: Deployment
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Health readiness secure production settings and monitoring; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## MIT-099 ? Backups restoration rollback and staging deployment guide

- Module: Deployment
- Priority: P3
- Dependencies: P0 tenant security and relevant preceding module work
- Implementation requirements: Backups restoration rollback and staging deployment guide; integrate with existing modules and enforce authorization.
- Files modified: None for this task.
- Test requirements: Focused automated tests and, where applicable, two-company isolated integration and workflow tests.
- Actual test results: Not run for this task.
- Status: NOT STARTED
- Remaining blockers: Implementation and verification pending.

## Security containment batch ? 2026-11-26

Unsafe user creation, editing, role assignment and employee-link endpoints, plus global role administration endpoints, now fail closed with HTTP 503 after membership checks. This is containment, not completion of MIT-004 or MIT-005. Files: `backend/routes/userRoutes.js`, `backend/routes/adminRoutes.js`, `backend/routes/rbac/role.routes.js`, `backend/__tests__/departmentTenant.integration.test.js`. Test: disposable MongoDB `npx jest --runInBand __tests__/departmentTenant.integration.test.js`: 1 suite, 8 tests passed. The test covers the listed alternate endpoints and a cross-company target; not every route or security surface is covered. User and role administration must be rebuilt tenant-safely before re-enabling.

Exact next task: MIT-004: implement scoped user creation and updates with server-owned organization, strict field allowlists and privilege checks; add two-company adversarial integration tests. Continue MIT-005 with tenant-specific roles and cache isolation before enabling role management.

## User profile security batch ? 2026-11-26

Both existing user update routes now share a tenant-scoped, administrator-only profile update with an explicit field allowlist; self, privileged, foreign and unauthorized targets are denied. Account creation, role assignment and employee linking remain fail-closed. Focused disposable-MongoDB suite: 9 passed. Full backend run: 99 passed, 6 failed, 0 skipped (15 suites; 14 passed, 1 failed). The prior report of a passing full suite predates the containment batch and does not describe the current worktree. Exact next task: finish MIT-004 secure invitation/provisioning, after employee ownership and cross-company relationship validation are established; restore the failing legacy workflows safely and retest.
