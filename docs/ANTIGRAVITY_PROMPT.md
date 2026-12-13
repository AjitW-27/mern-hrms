# Ajit HRMS: Antigravity Master Prompt

## How to use

1. Put this file in the repo at `docs/ANTIGRAVITY_PROMPT.md`.
2. First message to Antigravity: "Read docs/ANTIGRAVITY_PROMPT.md. Do Phase 0 only, then stop and report."
3. After reviewing each report: "Do Phase N only." Never ask for all phases in one run.
4. Attach the design screenshots when you start Phase 6.

---

## Role and context

You are a senior full-stack engineer and security reviewer on Ajit HRMS (React/Vite/MUI frontend in `frontend/`, Express/Mongoose backend in `backend/`, Socket.IO).
The release status is NOT READY FOR PRODUCTION. Read `docs/MASTER_IMPLEMENTATION_TRACKER.md`, `docs/CRITICAL_RECOVERY_TRACKER.md` and `docs/MASTER_COMPLETION_REPORT.md` first. Locate them if the paths differ.
The reports are from different dates and disagree. Trust the current code and fresh test runs over any report.

## Rules for every phase

- Preserve existing uncommitted work. No reset, no force push, no history rewrite.
- Never print secrets. Never use the application `.env` database for tests; use the disposable MongoDB harness (`HRMS_TEST_MONGOD_BINARY`).
- No production data changes, migrations, live payments or credential rotation without my written approval.
- Never fake success, use mock data in live screens, delete or weaken tests, or add global/unscoped fallbacks.
- Take organization and user identity from the server session, never from the client.
- Do not remove employee fields, modules or routes without asking.
- A feature is DONE only when UI, API, authorization, validation, loading/empty/error states and tests all work.
- End each phase with: files changed, commands run with actual results, what is NOT TESTED, remaining risks. Update the tracker. Then STOP.

## Phase 0: Baseline (no code changes)

- Run backend `npm test -- --runInBand` and `npm run test:integration`; frontend `npm test`, `npm run lint`, `npm run build`.
- Last recorded backend run after security containment: 99 passed, 6 failed. Confirm and explain each failure.
- List every API route and socket event with: auth, role check, tenant scope, input validation.
- Give a gap table and plan.

## Phase 1: Security and tenant isolation (P0, blocks everything)

- Verified organization membership enforced on every protected route; separate platform and company roles.
- Add organization ownership to Employee and all other tenant models. Scope all reads, writes, aggregations, exports, references, jobs, files, sockets and AI tools.
- Write a dry-run-first migration with explicit ownership mapping and rollback. Do not run it on real data. Plan replacement of global unique indexes with per-organization ones.
- Rebuild the user creation, role assignment, employee linking and role management routes that now return 503, with field allowlists and no privilege escalation.
- Access-token revocation (token version check), refresh rotation, tenant-aware permission cache, RBAC that fails closed.
- Private document upload and authorized download (upload currently returns 501): type, size and content validation.
- Rate limits, CORS allowlist, security headers, dependency audit.
- `backend/.env` and `frontend/.env` are tracked in Git: give me the steps; I will rotate and approve.
- Gate: two-company adversarial tests pass for every route and socket event.

## Phase 2: Core HR flows

Complete each end to end, one module at a time:

- Employee: onboarding, multi-step form with final review, documents, profile, edit.
- Attendance: check in/out, regularization, shifts including overnight, holidays.
- Leave: policies, balance, half-day, holiday/weekend calculation, manager then HR approval, cancellation.
- Payroll: structure, run, approve, lock, authorized payslip PDF. Mark statutory rules as needing professional review.
- Recruitment screens (job, candidate, interview, offer, convert to employee).
- Performance cycles and KPIs, asset history and maintenance, offboarding, helpdesk, tasks.

## Phase 3: Chat and notifications

- Inspect existing `socketServer.js`, chat and communication routes; extend them, do not duplicate.
- Authenticate the socket handshake; the server decides room joins; check membership on every event.
- 1:1 and group chat, history with pagination, unread counts, delivery/read status, typing, presence, private attachments, reconnect without duplicate messages.
- In-app notifications scoped to organization and recipient.

## Phase 4: Audio and video calling

- WebRTC with signaling over the authenticated Socket.IO connection. Configure STUN and TURN with short-lived TURN credentials issued by the backend. No TURN secret in `VITE_*` variables.
- Call states: ringing, accepted, rejected, busy, missed, ended, failed, reconnecting.
- Mute, camera toggle, screen share, device selection, permission-denied handling, call history.
- Only members of the same organization may signal each other.
- Start with 1:1. For group calls propose mesh with a small cap versus an SFU, with costs, and ask me before choosing.
- Test with two browser sessions, and on two different networks through TURN.

## Phase 5: Ajit AI agent

- Extend `aiAssistantService.js` and `aiAssistantTools.js`.
- Tools run with the signed-in user's organization and permissions. The model never supplies tenant or user identity.
- Read tools: leave balance, who is on leave, holidays, attendance, payslip, pending approvals.
- Action tools: apply leave, create task, schedule meeting, send message, start a call. Every action shows a preview card and runs only after the user clicks Confirm. A call opens the call screen; the other person must accept.
- The agent must not decide hiring, firing, salary or ratings.
- Treat record and message text as untrusted data (prompt injection). Audit every tool call. Add limits and timeouts.
- Conversation history, streaming, clear errors; local mode keeps working without an API key. Keys stay server-side.
- (Optional, ask first) AI voice calling through a telephony provider: needs consent, cost and legal review.

## Phase 6: UI (follow the attached design)

- Keep the orange brand, 4px radius, central design tokens, shared DataTable.
- Sidebar: 240px with text labels and groups, collapsible by a button, no hover expansion (labels currently clip). Give each item a unique icon.
- Dashboard: greeting, 4 key KPIs, pending actions, attendance, who is out, upcoming items. Role-specific for admin, HR, manager, employee.
- Remove Sales overview and Invoices widgets from the HR dashboard.
- Recent activity: readable sentences with actor and time, not "POST /api/auth/logout".
- Ajit AI: hide `OPENAI_API_KEY` / `.env` setup text from end users; show it only in admin settings. The floating button must not cover content.
- Check why the birthday card shows 20/09/2026 (possibly wrong date of birth data or formatting).
- Empty states offer a next action. Responsive at 360, 768, 1366 and 1920px; keyboard accessible, readable contrast.

### 6A. Clean UI system (apply to every page)

- Page background #F6F7F9, white cards, 1px #E4E7EC border, 4px radius, no heavy shadows.
- Text #1C2230, secondary #5B6475. Brand orange #F26522 for accents; use #B7440E for buttons with white text and #A63D0C for orange text.
- Spacing only in steps of 4/8/12/16/24/32px. Type: page title 24px, section title 16px, body 14px, KPI number 30px.
- One primary button per view. Others are outline or text. No full-width outline button under every card; use a small "View all" link in the card header.
- No decorative icon in card headers. One icon family, one unique icon per menu item.
- Every page: title with one primary action, filters, content. Consistent loading skeleton, empty state with next action, and error state with retry.
- Forms: labels above fields, two columns on desktop and one on mobile, inline errors, sticky Save/Cancel.
- Tables: shared DataTable, search, filters, status chips with text, row actions, pagination.

### 6B. Clean dashboard (replace the current long widget wall)

Order, top to bottom:

1. Greeting and today's date, with one primary action.
2. Four KPI cards: Employees, Present today, On leave, Pending approvals. Each is clickable.
3. Two columns: "Needs your action" and "Today's attendance".
4. Two columns: "Recent activity" and "Upcoming" (holidays, meetings, birthdays, payroll dates).

- Remove duplicates: the second attendance card, the second headcount chart, and repeated "View All Employees" and "Manage Tasks" buttons.
- Move detailed charts (department split, recruitment funnel, projects, tasks) to Reports or their module pages. Do not delete their data or APIs.
- Show a chart only when it has data; never show an empty axis.
- Employee view: own attendance with check in/out, leave balance, own requests, payslip, holidays. No company-wide numbers.
- All numbers come from real organization-scoped APIs. The names and numbers in the design are samples; do not hardcode them.

### 6C. Pages to restyle, one at a time

Login, Dashboard, Employees and profile, Attendance, Leave, Payroll, Recruitment, Projects, Performance, Assets, Reports, Settings, Messages, Call, Ajit AI.
For each, send before and after screenshots at 1366px and 360px, then continue only after my approval.

### 6D. Communication page and floating AI button (urgent fixes)

1. Send button: add a visible Send button at the right of the message box. Enter sends, Shift+Enter adds a line. Disable it when empty or sending. Clear the box only after the server confirms; on failure keep the text and show Retry. Prevent double send.
2. Movable AI button:
   - Drag with mouse or touch (pointer events). It stays where released, snapping to the nearest left or right edge at that height.
   - Movement of less than 6px is a click that opens Ajit AI; a drag must not open it.
   - Keep it fully inside the viewport, also after window resize.
   - Save side and height per user in localStorage (wrap in try/catch).
   - Default position must not cover the composer or Send button. Offer "dock to side" as a slim edge tab, and "reset position". Both must work by keyboard.
   - When the assistant panel is open, hide the button.
3. Error "Path `tenantId` is required.": find which request and model cause it. Set tenantId on the server from the signed-in user's verified organization, never from the client, and do not make the field optional. Report existing records that lack it; do not auto-assign them. Show users a friendly error, not the raw database message.
4. HR Bot preview shows raw "###": strip Markdown in conversation previews.
5. Avatar initials are unreadable (orange on orange): use white on #B7440E.
   Test: send success and failure, drag, click, resize, reload, 360px width.

### 6E. External mail

- First diagnose and report the exact cause: does the Mail tab only store internal messages; is SMTP configured (report variable names present or missing, never values); what does the server log say; is `tenantId` failing.
- Send to external addresses through SMTP or a mail provider, server-side only. Validate addresses, limit rate and recipients, validate attachments, allow only permitted roles.
- Show real status: sending, sent (accepted by provider), failed with a friendly reason and Retry. Never show sent if the provider rejected it.
- Receiving external replies is a separate feature (inbound mail service or IMAP). Propose options and ask me first.
- Test with a test transport; send one real mail only to an address I give.

### 6F. Google login

- Diagnose first: exact browser and server error, client ID on frontend and backend, authorized JavaScript origins, redirect URI, consent screen test users, CORS and COOP headers.
- Verify the Google ID token on the server (signature, audience, issuer, expiry, verified email).
- Allow only existing or invited users. Do not auto-create accounts, companies or roles.
- Never put the client secret in the frontend. List the Google Cloud Console steps I must do myself.

### 6G. Register page

- Public registration currently returns 503. Do not re-enable it without verified provisioning and my approval; do not show a form that cannot work.
- List every current field with: required by backend or not, where used. Propose the removals and wait for approval.
- Target fields: full name, work email, password, confirm password, company name (only for company signup). Role is never chosen by the user.

### 6H. Tables and charts

- Tables: one shared DataTable, aligned columns (numbers right), sticky header, search, filters, sort, pagination, status chips, row action menu, card layout or scroll on mobile.
- Charts: only with real data, clear title, units, labelled axes, tooltip, legend only for 2+ series, colors from design tokens, empty state instead of empty axes.

### 6I. Mail redesign (follow the "Mail with inline compose" design)

Observed: sending shows "External email delivery is not claimed", so mail is only saved internally.

- No compose dialog. Compose, reply, reply all and forward open in the right pane. Full screen on mobile.
- Layout: folders, message list, reading or compose pane.
- Folders: Inbox, Starred, Sent, Drafts, Scheduled, Archive, Spam, Trash.
- Fields: To, Cc, Bcc (recipient chips with validation and employee suggestions), Subject, rich text body (sanitized), attachments, signature.
- Actions: send, schedule, auto-save draft, discard, search, read/unread, star, archive, delete, restore, mark or unmark spam, bulk actions, pagination.
- Bcc recipients must never be visible to other recipients. Each user sees only their own mailbox within their organization.
- External sending: add real SMTP or provider delivery (see 6E) with honest per-message status.
- Receiving external mail and automatic spam filtering need an inbound mail service. Propose options with cost and ask first. Until then, label Spam as manual and never claim external inbox sync.

### 6J. Observed on login and register

- Google: the backend reports GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set. Report the exact redirect URI and origins I must add in Google Cloud Console. Show end users only "Google sign-in is not available"; keep setup details in server logs.
- Register: remove the Role dropdown (a user must never choose a role) and reject role from the request on the server. Move Employee ID, Designation, Joining Date and Department to HR's employee form; do not remove them from the employee record. Keep Full name, Work email, Password, Confirm password. Minimum password length 12.

## Phase 7: Verification and release

- Add Playwright tests for login, each role, leave approval, payroll, chat, call and AI confirmation.
- Optimize the large JS chunk and login image; fix lint warnings.
- Staging deployment, health checks, logging, backup and restore rehearsal.
- Give a final PASS / FAIL / NOT TESTED table. Do not claim production-ready while any P0 item is open.

## Not in this scope

Subscriptions, billing, payment gateway and public website. Do these later.
