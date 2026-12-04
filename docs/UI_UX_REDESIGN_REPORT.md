# AJIT HRMS UI/UX redesign report

## Delivered foundation

- Consolidated table rendering through `frontend/src/components/common/DataTable.jsx` (also exported by the existing `DataGrid` and `GradientTable` adapters). Active module pages therefore share the same toolbar, column menu, filters, export, action menu, empty/loading/error surfaces, and compact icon pagination.
- Implemented a viewport application shell in `components/layout/dashLayout.jsx`: `100dvh` fallback, bounded app chrome, one content scroll region, no artificial footer space, and safe `min-width`/`min-height` flex boundaries.
- Kept navigation independently scrollable only in `.sidebar-navigation`, with its scrollbar visually hidden while wheel, keyboard, and touch scrolling continue to work. The fixed logo/organization area and logout area remain outside that region.
- Retained the responsive drawer implementation: persistent 240px/64px desktop navigation and a MUI modal drawer with backdrop, Escape handling, focus trap, close control, and post-navigation close behavior on small screens.
- Separated app navigation from page context. The top bar now presents breadcrumbs and account controls; module pages present a consistent page title and description.

## Data-grid contract

`DataTable` measures its real `page-content` workspace beneath page headers. It has a fixed outer height with a flexible, internally scrolling table body; toolbar, sticky header, and footer do not move. The outer card has a 320px minimum and does not derive its height from record count. This preserves the frame for zero, loading, error, one-row, and large-result states.

The compact footer reports a valid record range, rows-per-page choices of 10/25/50/100, page count, and first/previous/next/last icon buttons. Empty result sets report `0 records` and `Page 0 of 0`; their navigation is disabled.

## Permission treatment

The sidebar already filters modules using RBAC and explicitly excludes asset management for non-privileged users. `ProtectedRoute` still protects direct asset URLs. `ModulePage` now also derives create, edit, and delete availability from the signed-in role/RBAC permissions before showing mutation controls, preventing an employee from seeing **Add Asset** or management actions. Backend authorization is unchanged and remains authoritative.

## Modified in this update

- `frontend/src/components/layout/dashLayout.jsx`
- `frontend/src/components/layout/AppHeader.jsx`
- `frontend/src/components/common/PageHeader.jsx`
- `frontend/src/components/common/ModulePage.jsx`
- `frontend/src/components/common/DataTable.jsx`
- `frontend/src/index.css`
- `frontend/tests/theme.test.mjs`

The pre-existing shared theme (`theme/designTokens.js`, `theme/applicationTheme.js`) provides the approved coral/graphite palette, Inter/Noto Sans Devanagari type stack, 4px geometry, compact table styles, and semantic states.

## Verification

- `npm test` — passed: 11/11.
- `npm run lint` — completed with 0 errors; existing unrelated warnings remain in legacy screens.
- `npm run build` — passed.
- Browser automation inventory was unavailable in this environment, so no authenticated runtime screenshots could be captured. The production build and source-level shared-grid tests verify the rendered component path; a signed-in visual QA pass is still required for every tenant role and live API state.
