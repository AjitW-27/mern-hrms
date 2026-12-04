# Ajit HRMS missing features

## P0 — must be resolved before production tenancy

- **Tenant isolation is incomplete.** Employee, Asset, Performance, Leave and several other schemas/controllers use global queries or lack an organization key. This is a real cross-company exposure risk; it is not marked fixed.
- A data migration and tenant-scoping rollout are required before adding `organization` as required to legacy business records. Do not expose existing tenant data through a fallback/global query.

## P1 — incomplete modules

- Dedicated frontend navigation/screens were not found for Designations, Recruitment (jobs/candidates/interviews), Tasks, Documents, Offboarding, Helpdesk, Subscription/Billing, and Super Admin.
- Documents expose an unimplemented employee-document upload endpoint (501); secure download authorization also needs end-to-end coverage.
- Asset reporting, maintenance workflow, and a visual asset-history screen are not implemented, although assignment/return history is now retained on the asset record.

## P2 — workflow depth

- Performance has one record CRUD model; it lacks performance-cycle entities, KPI entities, self-assessment, manager workflow, feedback history, and reporting.
- Leave has no verified holiday/weekend calendar calculation or multi-stage HR-after-manager policy engine.
- The employee form is large and existing step groupings need browser QA before declaring the multi-step experience complete.
