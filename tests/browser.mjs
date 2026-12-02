import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.TEST_URL || "http://127.0.0.1:4175";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ["--no-sandbox"],
});
const errors = [];
await mkdir("test-results", { recursive: true });
const check = async (locator, phrase) => {
  await locator.waitFor({ state: "visible" });
  if (phrase) assert.match(await locator.innerText(), phrase);
};
const visit = async (page, path = "") => {
  await page.goto(base + "/#/" + path);
  await page.locator("h1").waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
    path + " spills viewport",
  );
};
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1024 },
    acceptDownloads: true,
  });
  page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(String(e)));
  await visit(page);
  await check(page.getByRole("heading", { name: "Dashboard", exact: true }));
  await page.screenshot({ path: "test-results/dashboard.png" });
  for (const [path, name] of [
    ["orders", "Laundry orders"],
    ["customers", "Customers"],
    ["services", "Services & pricing"],
    ["payments", "Payments"],
    ["pickup", "Pickup management"],
    ["reports", "Reports"],
    ["activity", "Activity logs"],
    ["staff", "Staff management"],
    ["settings", "Settings"],
  ]) {
    await visit(page, path);
    await check(page.getByRole("heading", { name, exact: true }));
  }
  await visit(page, "orders/new");
  await page.getByRole("button", { name: "Add customer" }).click();
  await page.getByLabel("Full name").fill("Laundry QA Customer");
  await page.getByLabel("Mobile number").fill("09990000091");
  await page.getByRole("button", { name: "Save customer" }).click();
  await page.getByLabel("Weight (kg)").fill("5");
  await check(page.locator("dl .total dd"), /350\.00/);
  await page.getByLabel("Initial payment (optional)").fill("200");
  await page.getByRole("button", { name: "Create order" }).click();
  await check(page.getByRole("heading", { name: "LF-1076", exact: true }));
  await check(page.getByText("Partial", { exact: true }));
  await check(page.getByText("₱150.00", { exact: true }));
  await page.getByRole("link", { name: "Edit order" }).click();
  await page
    .getByLabel("Special instructions (optional)")
    .fill("Fictional QA instructions");
  await page.getByRole("button", { name: "Save changes" }).click();
  await check(page.getByText("Fictional QA instructions"));
  await page.getByRole("button", { name: "Move to Washing" }).click();
  await visit(page, "services");
  await page
    .getByRole("button", { name: "Edit Wash & Fold", exact: true })
    .click();
  await page.getByLabel("Rate (₱)").fill("80");
  await page
    .locator("dialog")
    .getByRole("button", { name: "Save changes" })
    .click();
  await visit(page, "orders/new");
  await page.getByLabel("Weight (kg)").fill("5");
  await check(page.locator("dl .total dd"), /400\.00/);
  await visit(page, "orders/LF-1076");
  await check(
    page
      .locator(".panel")
      .filter({ has: page.getByRole("heading", { name: "Payment summary" }) })
      .getByText("₱350.00", { exact: true }),
  );
  await check(page.getByText("₱150.00", { exact: true }));
  for (const step of ["Drying", "Folding / Ironing", "Ready for Pickup"])
    await page.getByRole("button", { name: "Move to " + step }).click();
  await page.getByRole("button", { name: "Mark as claimed" }).click();
  await check(page.locator("dialog").getByText(/₱150.00 outstanding/));
  await page.locator("dialog").getByRole("button", { name: "Go back" }).click();

  await page
    .getByRole("button", { name: "Record payment", exact: true })
    .click();
  await page.getByLabel("Payment method").selectOption("GCash");
  await page
    .locator("dialog")
    .getByRole("button", { name: "Record payment" })
    .click();
  await check(page.getByText("Paid", { exact: true }));
  await page.getByRole("button", { name: "GCash · ₱150.00" }).click();
  await check(page.getByText("Demo receipt • Not a tax document"));
  await page.pdf({ path: "test-results/receipt.pdf", format: "A4" });
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Mark as claimed" }).click();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Mark as claimed" })
    .click();
  await page.reload();
  await check(
    page
      .locator(".badge")
      .getByText("Claimed", { exact: true })
      .or(page.locator(".badge").filter({ hasText: "Claimed" })),
  );
  await check(page.getByText("Fictional QA instructions"));
  await page.getByRole("button", { name: "Search workspace" }).click();
  await page
    .getByRole("textbox", { name: "Search order ID, customer or service" })
    .fill("LF-1076");
  await check(page.locator("dialog").getByRole("link", { name: /LF-1076/ }));
  await page.getByRole("button", { name: "Close dialog" }).click();
  await visit(page, "orders");
  await page
    .getByRole("textbox", { name: "Search orders or customers" })
    .fill("Laundry QA Customer");
  await check(page.getByRole("link", { name: "LF-1076", exact: true }));
  await page.getByLabel("Filter by status").selectOption("Received");
  await check(page.getByText("No results found"));
  await visit(page, "reports");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  assert.match((await file).suggestedFilename(), /laundryflow-report.*\.csv/);
  await page.getByRole("button", { name: "Profile and demo role" }).click();
  await page.getByRole("button", { name: "Staff view" }).click();
  assert.equal(
    await page.getByText("Collected revenue", { exact: true }).count(),
    0,
  );
  assert.equal(
    await page.getByRole("link", { name: "Staff Management" }).count(),
    0,
  );
  await visit(page, "settings");
  await check(page.getByRole("heading", { name: "Dashboard", exact: true }));
  await visit(page, "services");
  assert.equal(
    await page.getByRole("button", { name: "Edit Wash & Fold" }).count(),
    0,
  );
  await page.getByRole("button", { name: "Profile and demo role" }).click();
  await page.getByRole("button", { name: "Admin view" }).click();
  await visit(page, "settings");
  await page.getByRole("button", { name: "Reset demo data" }).click();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Reset demo data" })
    .click();
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("laundryflow.v1")).orders.length,
    ),
    75,
  );
  for (const width of [390, 820]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.on("pageerror", (e) => errors.push(String(e)));
    await visit(p);
    await p.screenshot({ path: "test-results/dashboard-" + width + ".png" });
    if (width === 390) {
      await p.getByRole("button", { name: "Open navigation" }).click();
      await p
        .getByRole("navigation")
        .getByRole("link", { name: "New Order", exact: true })
        .click();
    } else {
      await p.getByRole("button", { name: "Collapse sidebar" }).click();
      await p.goto(base + "/#/orders/new");
    }
    await check(p.getByRole("heading", { name: "Create new order" }));
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await p.screenshot({ path: "test-results/new-order-" + width + ".png" });
  }
  assert.deepEqual(errors, []);
  console.log(
    "Browser pass: 11 routes, customer/order creation, pricing, partial and full payments, receipt, edit, fulfillment and reload, search, filter, export, Staff restrictions, reset, desktop/tablet/mobile.",
  );
} finally {
  await browser.close();
}
