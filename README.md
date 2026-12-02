<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/laundryflow-logo-dark.svg">
    <img src="public/brand/laundryflow-logo.svg" alt="LaundryFlow" width="340">
  </picture>
</p>

<h1 align="center">LaundryFlow</h1>
<p align="center">Laundry shop operations, from drop-off to pickup.</p>

LaundryFlow is a **frontend-only demo** for a neighborhood laundry shop. It helps counter staff quote mixed orders, record deposits, track processing, and manage pickup. Admins configure the rates; staff enter what the customer brings. Prices are shown in Philippine pesos (PHP).

[Quick start](#quick-start) · [Demo workflow](#try-the-demo) · [Development](#development) · [Project layout](#project-layout)

## What it does

| Area | Features |
| --- | --- |
| Services & pricing | Admin-managed per-kilogram, bracket, per-item, per-load and flat pricing, with a live preview, minimums, rounding, and service and express fees. |
| Orders | Mix multiple services in one order. See measured vs. billable weight and an itemized quote. Confirmed quotes keep their rates; Admin corrections record a reason. |
| Payments and pickup | Record demo deposits and settlements, print receipts, and move orders through configured stages to pickup. |
| Shop operations | Search customers or orders, view reports and activity, export reports to CSV, and switch between Admin and Staff demo views. |

## Quick start

**Windows, using the release ZIP**

1. Install **Node.js 24** if it isn't already installed.
2. Extract the full ZIP. If an older LaundryFlow preview is open, close it first.
3. Double-click **`Start LaundryFlow.cmd`** and keep its window open.
4. Open **[http://127.0.0.1:4173](http://127.0.0.1:4173)** in your browser.

The release ZIP includes a prebuilt `dist/` folder, so this path does not require `npm install`. Use the development steps below for a source checkout without `dist/`. Do not open `dist/index.html` directly.

## Try the demo

With a fresh demo catalog:

1. In **New Order**, select Maria Santos and **Wash & Fold**. Enter **1.8 kg**. With the 3 kg minimum, the quote shows **1.8 kg measured**, **3 kg billable**, and **₱210** due.
2. Change the weight to **4 kg**, then use **Add service line** to add **1 Comforter** and **3 Ironing items**. The quote is **₱445**. Enter a **₱200** deposit; the order should show **₱245 outstanding**.
3. Record the remaining payment, advance the order through processing, and mark it claimed in **Pickup Management**.
4. Switch to **Staff view** from the profile menu to check which actions are available to counter staff. Switch to **Admin view** to edit service rates under **Services & Pricing**.

If you already have saved records, keep the **same browser profile and exact URL**, including the hostname and port. Existing rates are not overwritten on upgrade. See the [pricing guide](docs/PRICING.md) to set up the sample catalog without resetting anything.

## Development

Install Node.js 24, open a terminal at the project root, and run:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local address printed by Vite. On macOS or Linux, use `npm` and `npx` instead of `npm.cmd` and `npx.cmd`.

```powershell
npm.cmd run lint     # ESLint
npm.cmd test         # Business rules, pricing, and storage
npm.cmd run build    # Static production output in dist/
```

For browser checks, install Chromium once with `npx.cmd playwright install chromium`. After building, run `npm.cmd run preview -- --port 4175 --strictPort`. While the preview is running, use a second terminal for `npm.cmd run test:browser` and `npm.cmd run test:pricing-browser`.

To host it, serve the contents of `dist/` on a static host. Hash-based routing does not need server-side route rewrites. There is no app API to deploy.

## Project layout

Built with **React**, **Vite**, **Tailwind CSS**, **React Router**, and browser **LocalStorage**.

| Path | Responsibility |
| --- | --- |
| `src/app/` | Routes, state providers, and application commands |
| `src/features/` | Dashboard, orders, pricing, customers, payments, pickup, and other screens |
| `src/domain/` | Pricing, validation, order transitions, balances, and reporting |
| `src/services/storage/` | Versioned demo records and LocalStorage access |
| `src/components/` | Shared controls, charts, dialogs, and navigation |
| `public/brand/` | Logo, wordmarks, and app icon in SVG and PNG |
| `tests/` | Node tests and Chromium regression suites |

See the [pricing guide](docs/PRICING.md), [architecture notes](docs/REFACTOR.md), and [logo usage guide](docs/BRAND.md).

## Demo data and limits

Data is saved in the current browser, not synced across devices. The Admin and Staff views are demonstrations, not authenticated accounts. Recorded payments are labels and amounts only; the app does not charge cards or connect to GCash. Use sample data, not real customer or payment information. **Settings → Reset demo data** replaces the records saved at that browser address.
