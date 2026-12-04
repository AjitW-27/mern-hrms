# Phase 6: security foundation and continuation

## Deployment status

The application is **not safe for independent companies to share a deployment**. The organization and audit endpoints have a limited membership boundary; the rest of the application does not. Do not onboard additional tenants or enable commercial subscriptions until an end-to-end isolation audit and tests pass.

The current `User.organization` is a single organization reference, not a verified multi-membership system. Company roles and role caches are global. Many models, including employees, lack organization ownership, and many controllers and aggregation pipelines query globally. Existing uploads, Socket.IO, background jobs, AI tools, reports, and relationship validation require a tenant-by-tenant review. Platform roles are not separated from company roles. Public organization creation is disabled until secure provisioning exists; ordinary organization deletion is disabled.

The organization and audit APIs now require `User.organization`. Existing accounts with no membership receive `TENANT_MEMBERSHIP_REQUIRED` on those endpoints. The admin user-management APIs are not yet tenant-scoped and must not be exposed to separate companies. Changes to membership must be performed only through a separately authorized operational process until secure membership administration exists.

## Migration strategy (not executed)

1. Back up and restore-test the database; inventory all collections and indexes, including records with missing, invalid or ambiguous ownership and cross-record references.
2. Review an explicit ownership mapping with the data owner. Never infer ownership where evidence is ambiguous. Quarantine unresolved records for manual review.
3. Design tenant fields and compound indexes, including an index migration plan that detects duplicate keys before replacing existing global uniqueness constraints. Account for all collections, files and references.
4. Rehearse a reversible, idempotent migration on an isolated copy. Record counts and checksums, validate every relationship, and test rollback. Do not change production data without explicit authorization.
5. Backfill historical audit ownership only where ownership is provable; retain ambiguous records outside tenant-visible audit queries. Require authenticated membership before enabling tenant-facing endpoints.
6. Deploy tenant enforcement and migration together after reviewing a maintenance and rollback plan; run isolation tests and verify backups before admitting another company.

## Exact continuation checklist

1. Inventory all active routes, models, indexes, uploads, socket events, scheduled jobs and AI tools; trace their ownership and permissions. Resolve the duplicate Organization model definition without changing stored data.
2. Implement authenticated, verified membership and organization status, separate platform roles, and tenant-aware role lookup/cache keys. Restrict membership assignment; ensure platform staff receive no implicit employee-data access.
3. Add tenant ownership to all resources and enforce it in every read, write, aggregation, population and cross-record relationship. Scope user and role administration, notifications, reports, AI, uploads, Socket.IO, search and jobs. Test direct IDs and adversarial cross-company requests for every module.
4. Implement safe company registration, verification, recoverable provisioning and resumable setup only after isolation is demonstrably complete.
5. Implement versioned plans, subscription lifecycle, atomic usage limits and backend entitlements; build company billing/usage views and platform administration.
6. Implement a sandboxed payment-provider abstraction, signed and idempotent webhooks, reconciliation, immutable billing records and invoice generation. Do not enable live charges without explicit approval.
7. Add company branding, platform support, leads, public pages, real analytics and idempotent notifications, with English, Hindi and Marathi translations.
8. Complete privacy, export, retention, secure file access, suspension, audit and scoped support access. Run isolated integration, concurrency, security and end-to-end regression tests before release.

No payment provider, subscription, invoice, registration or SaaS portal is implemented in this subset. No new environment variables or database schema changes were introduced.
