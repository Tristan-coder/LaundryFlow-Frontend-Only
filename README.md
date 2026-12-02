# LaundryFlow 1.2.0

A frontend-only laundry operations demo built with React and Vite. Includes a prebuilt static bundle and fictional records. No production sign-in, backend, database, SMS, email, or payment gateway.

## Open on Windows

1. Extract the whole ZIP and install Node.js 24 if it is not already installed.
2. Double-click **Start LaundryFlow.cmd** and leave the window open.
3. Open **http://127.0.0.1:4173** in your browser.

No npm install is needed to run the included build. The launcher only serves static files on your computer. Avoid opening dist/index.html directly; browser modules need HTTP.

## Edit in VS Code

Open the extracted folder and run:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the Local address Vite prints. Run `npm.cmd test` for business-rule and storage tests, `npm.cmd run lint` for code checks, and `npm.cmd run build` to rebuild. The `dist/` directory can be served by a static web host without an API or rewrite rules; routing is hash-based.

## Try the workflow

1. Choose **New Order**. Select Maria Santos and **Wash & Fold**. Enter **5 kg** for a **₱350.00** total.
2. Optionally record **₱200.00** in cash. The new order should show **Partial**, with **₱150.00** outstanding.
3. Record the rest, view the receipt, and advance the order through processing to **Ready for Pickup**.
4. Open **Pickup Management** and mark it claimed. Unpaid balances require a second confirmation.
5. Use the top-right profile menu to switch between Admin and Staff. Staff can process orders and payments but cannot modify pricing, staff, or business settings; Staff reports show operational rather than finance totals.
6. In Admin **Settings**, use **Reset demo data** to restore the seed records in this browser.

## Try configurable pricing

Go to **Services & pricing** in Admin view to set rates, weight rules and service fees. The live preview does not save changes. Staff uses **New Order → Add service line** to combine different bags or items. On a fresh demo, **1.8 kg Wash & Fold = ₱210** (3 kg minimum). For a mixed order, **4 kg Wash & Fold + 1 Comforter + 3 Ironing items = ₱445**.

If you already used LaundryFlow, your original catalog stays unchanged. To try the numbers without resetting anything, see [docs/PRICING.md](docs/PRICING.md).

## Run the browser regression suite

After `npm.cmd ci`, install the test browser once:

```powershell
npx.cmd playwright install chromium
npm.cmd run build
npm.cmd run preview -- --port 4175 --strictPort
```

Leave the preview running. Open another PowerShell in the same folder and run `npm.cmd run test:browser` and `npm.cmd run test:pricing-browser`. The browser script writes demo screenshots and a sample receipt to `test-results/`, and accepts `TEST_URL` and `CHROMIUM_PATH` overrides.

## Architecture and upgrade notes

See [docs/REFACTOR.md](docs/REFACTOR.md) for the audit, actual source layout, architecture, verification, and backend recommendations.

This version uses the same LocalStorage key and reads existing records from 1.0 and 1.1. To see existing demo records, use the **same browser profile and exact address** (including hostname and port). Close the old launcher before starting the new one. Do not reset demo data to upgrade.

Records are not synced or backed up. The app has no production authentication. GCash only labels a mock payment. Do not enter real customer or payment information.
