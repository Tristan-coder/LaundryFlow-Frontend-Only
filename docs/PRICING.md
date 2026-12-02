# LaundryFlow 1.2.0: configurable pricing and mixed orders

## Use it on Windows
1. Extract the ZIP. Close the old launcher, then open **Start LaundryFlow.cmd**. Visit **http://127.0.0.1:4173**. Node.js 24 is needed to serve the prebuilt files; there is no app backend.
2. Select **Admin view** in the profile menu. Go to **Services & pricing**, open a service, set its pricing rules, and save. The live quote in this dialog is a preview only.
3. Open **New Order**. Pick a customer and service, then enter measured kilograms or a whole item/load count. Use **Add service line** for a different bag or service. Confirm the itemized quote before creating the order.
4. Record a deposit at drop-off or later on the order. The balance drops only when a payment is recorded. Follow processing and pickup on the order as before. Find an order by ID, customer name, phone, or service.
5. For an existing quote, only Admin can change quantities, services or charges, with a reason. Quantity corrections use the original line's pricing rules. After processing starts, keep the original service lines; an Admin can still correct a quantity or fee on an open order. Quote history lists before/after amounts and reasons. A new total cannot be lower than payments already recorded.

## Walk-through

| Input | Expected total |
|---|---:|
| Wash & Fold at ₱70/kg, 5 kg | ₱350 |
| Wash & Fold at ₱70/kg, 1.8 kg on scale with a 3 kg minimum | ₱210 (actual 1.8 kg, billed 3 kg) |
| Wash, Dry & Fold at ₱90/kg, 4 kg, Express at ₱50/order | ₱410 |
| Wash & Fold 4 kg, one ₱120 Comforter, and three ₱15 Ironing items | ₱445 |
| ₱200 deposit on the ₱445 mixed order | ₱245 outstanding |

The sample rates are illustrative, not market research. A fresh demo includes ₱70/kg with the 3 kg minimum and a ₱120 Comforter service. Existing catalog data is **not** changed automatically. For these examples on a prior install, edit Wash & Fold to ₱70/kg with **Minimum billable weight → 3 kg**, add Comforter as **Per item → ₱120**, and check the express fee in **Settings**. The old records stay intact. No reset is needed. Changing a configured rate leaves existing quotes unchanged.

## Pricing rules, explained
- **By kilogram:** exact scale weight, rounded up to the next 0.5 kg, or rounded up to the next 1 kg. Choose a minimum weight or a minimum monetary charge, not both. If there is a minimum weight, it is applied before upward rounding.
- **By bracket:** thresholds are inclusive, in ascending order. “Up to 3 kg” means 3.00 qualifies; 3.01 must use the next bracket. The order won't price a weight beyond the last bracket. Brackets do not stack with a minimum or rounding rule.
- **By item/load:** charge the configured rate for each whole item or load. **Flat:** charge once for that service line. You can attach a fixed service fee once per line. Express is separate and applied only once per order.
- **Discounts:** Admin can apply either a fixed amount or a percentage. A percentage applies to the combined subtotal including fees, rounded to the nearest centavo. A discount cannot produce a negative order total.
- **Processing:** mixed orders follow the combined required stages once and are picked up as one order. There is no independent per-line pickup or payment.
- **Duplicate submissions:** repeating the same order/payment form submission in the current browser does not create a second record. Two deliberate payment entries are still separate. This is not a multi-terminal guarantee.
- **Snapshots:** calculations use integer centavos and hundredths of a kilogram; the same functions power previews and saved quotes. Confirmed quotes store each line's pricing rule, quantity, effective rate or bracket, fees and totals. Recorded adjustments keep earlier snapshots.
- **Storage:** use the same browser profile and exact URL to see your existing records. New fields extend the browser format. Use 1.2 or later to edit mixed orders; older releases do not understand their line items. This prototype does not sync, back up, authenticate, or take real payments.

## Where it is implemented
`src/domain/pricing.js` holds rule validation and line/order calculations; `src/domain/orderPricing.js` handles applying saved line snapshots. `src/features/pricing/` owns the rule editor and shared quote breakdown. The order editor hook ties these into input and commands. `services/storage/snapshot.js` checks legacy and extended records. See `docs/REFACTOR.md` for the prior architecture audit.

## Verification
23 Node tests, ESLint, the production build, the original all-route Chromium suite, and the dedicated pricing Chromium suite. Browser scenarios include Admin preview/service changes, Staff mixed ordering, deposit, phone search, preserved original rates, quote correction and reloading, and an editor at 390 px. An order created in 1.1.0 also reopened with its original price, deposit and balance, without a write on startup. The test suite uses a local static preview: no Windows-specific launcher execution, hosted deployment, or real payments were tested.
