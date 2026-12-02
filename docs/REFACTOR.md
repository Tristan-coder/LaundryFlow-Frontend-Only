# LaundryFlow 1.1.0: frontend refactor

## 1. Audit of the existing implementation

| Found in 1.0.0 | Change and reason |
|---|---|
| Orders, unrelated admin screens, and analytics were bundled in three broad modules of 717–885 lines each. All screens were imported at startup. | Split routes by feature and defer non-dashboard screens. Cross-workflow modals stay with their owning feature; shared charts are not owned by a route. |
| The domain module mixed demo data, reads, formatting, validation, and every mutation. Each edit cloned the entire data snapshot. | Separate read models, command handlers by subject, validation, metrics and seed data. The dispatcher drafts only collections and records a command can mutate. Failed commands do not commit anything. |
| The application context included data, commands, currency formatting, demo role and transient toasts in one value. | Independent contexts keep toast changes from notifying all data consumers. Order form fields, route filters, search and dialog state stay local. Pricing and balances are derived. |
| The repository checked only top-level arrays. Some malformed records could reach React, while storage failures and malformed JSON shared the same warning. | Validate version 1 snapshots at the storage boundary. Use demo data with a clear banner when the browser blocks storage or records are unreadable, and leave unreadable bytes untouched at startup. |
| Form command submission/error handling was repeated. Revenue repeatedly filtered all payments for each date. Table pagination used an effect to reset derived state. | Share form command feedback and reusable UI; aggregate money by day/order once where needed; derive date/price formatting and reuse formatter instances; reset table state on result-count changes without an effect. |
| One long stylesheet and no automated lint configuration. | Separate CSS by responsibility with shared tokens and Tailwind build-time utilities. No Preflight reset, so the existing cascade remains intact. Add ESLint for imports, JSX variables and hook correctness. |

Refactor order: establish a passing baseline, split modules and rerun the existing business-rule tests, separate storage, state and projections, then run browser/visual regression checks and package. This is a continuation of the original application, not a rewrite.

## 2. Resulting source layout

```text
src/
  main.jsx                  Mount React and load global styles
  app/
    App.jsx                 Provider and error boundary
    router.jsx              Hash routes, lazy screens, Admin guard
    dispatch.js             Run one validated command against a draft
    providers/              Shared data, role, actions, currency and feedback
  components/
    layout/                 Navigation, shell, search and workspace feedback
    shared/                 Shared command form and charts
    ui/                     Actions, surfaces, inputs, badges, tables and dialogs
  features/
    activity/  customers/  dashboard/  orders/  payments/
    pickup/    reports/    services/   settings/  staff/
  hooks/                    Reusable command feedback
  domain/                   Order/customer/payment/admin rules, selectors and analytics
  data/                     Fictional demo seed
  services/storage/         Browser adapter, repository and snapshot contract
  lib/                      Browser CSV export
  styles/                   Tokens, split CSS, responsive and print rules
tests/                      Node tests and Chromium smoke suite
```

## 3. How a change flows

On a new order, `OrderFormPage` renders the form; `useOrderEditor` holds input state and asks shared domain code for the fee and price. The hook submits through `useCommand`. The provider dispatches `saveOrder`, whose domain handler validates the customer, service, quantity, dates, price snapshot, discount and optional payment. The dispatcher produces a new state only if the entire operation succeeds. The provider publishes that state and the repository saves it. No screen calls LocalStorage directly. Read-only selectors produce dashboard and report summaries independently of React.

The common dialogs remain reusable across order, customer, payment and pickup pages. Domain modules do not depend on React, storage or UI. Data and business rules still use fictional records and integer centavos, not payment infrastructure. Admin and Staff are demonstration modes, not authenticated roles.

## 4. Behavior and compatibility

- Preserved all routes, order stages, pricing policy, snapshots, payment and pickup flows, reports, role-specific controls and responsive interface.
- Missing edit IDs now report “not found” instead of silently creating a new customer, service or staff record. Blank or negative prices and impossible clock times fail validation. Zero pricing remains valid.
- Retains the original key, `laundryflow.v1`, and schema number 1. Existing valid records are not reseeded. Moving to a different localhost port, hostname or browser profile shows separate LocalStorage; this is normal browser behavior.
- If stored data is malformed, the app shows sample data and a warning. It does not replace the old value on load. A successful save or confirmed reset then replaces it. The global error boundary provides a reload path for unexpected rendering errors.
- No server API, database, hosted changes or new production integrations. `dist/` is a static build; the bundled Node launcher is for local file preview only.

## 5. Verification and measurement

| Check | Result |
|---|---|
| `npm run lint` | Passed, zero warnings/errors. |
| `npm test` | 15 passing Node tests: discounts/fees, balances, transitions, validation, atomic rejected commands, report and dashboard figures, search/sort, snapshot compatibility and storage failure. |
| `npm run build` | Passed. |
| Chromium production-build smoke | Passed all 11 navigation destinations, search, filters, customer/order creation and edit, historical rate retention, partial/full payment, receipt PDF, pickup warning/claim, CSV export, role restrictions, reload/reset and 1440/820/390 px layouts. |
| Visual parity against 1.0.0 | Pixel-identical screenshots at 1440 and 390 px for Dashboard, Orders, New Order and Reports using the same fixed demo date. |
| Version and storage checks | A partially paid order saved in the original app opened in the refactor with its original balance. Malformed and blocked browser storage still showed the dashboard with a warning. |
| Dependency audit | `npm audit` reported zero vulnerabilities at verification time. |

Dashboard entry JavaScript (the JavaScript sent for a first dashboard load, excluding styles and fonts), measured with the same Vite production build: **347.37 → 320.86 kB minified**, about **7.6% smaller**; Vite gzip estimate **107.67 → 102.41 kB**. Deferred screens load when visited. These are bundle artifacts, not claimed page-load speedups or whole-app savings. The browser checks ran against an isolated local static preview; the Windows CMD launcher and other browser engines were not executed.

## 6. When backend work starts

1. Define the API contract and loading/error states before replacing browser reads and writes. The current synchronous repository is a seam, not a ready-made remote API. Replace its provider-side orchestration with async request and cache handling while keeping domain selectors and UI.
2. Enforce real authentication and roles on the server. Revalidate quantities, snapshots, payment amounts and status transitions there. Make payments and fulfillment transitions idempotent and atomic.
3. Plan an explicit, opt-in import if demo records are needed. Use server-generated IDs, audit history and backups; never migrate browser records silently.
4. Once real volumes are known, measure server-side pagination/filtering and concurrent edits before adding client cache layers.
