import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.TEST_URL || "http://127.0.0.1:4175";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ["--no-sandbox"],
});
const errors = [];
const key = "laundryflow.v1";
const snapshot = (page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const open = async (page, path, heading) => {
  await page.goto(base + "/#/" + path);
  await page.getByRole("heading", { name: heading, exact: true }).waitFor();
};
const total = async (container, expected) => {
  await container
    .locator("dl .total dd")
    .getByText(expected, { exact: true })
    .waitFor();
};

try {
  await mkdir("test-results", { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1024 },
  });
  page.setDefaultTimeout(9000);
  page.on("pageerror", (error) => errors.push(String(error)));
  await open(page, "services", "Services & pricing");
  await page
    .getByRole("button", { name: "Edit Wash & Fold", exact: true })
    .click();
  const dialog = page.locator("dialog");
  await total(dialog, "₱210.00");
  await dialog.getByText("3 kg", { exact: true }).waitFor();
  await dialog.getByLabel("Preview as express").check();
  await total(dialog, "₱260.00");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Add service", exact: true }).click();
  await dialog.getByLabel("Service name").fill("Bedding Packages");
  await dialog.getByLabel("Pricing model").selectOption("bracket");
  await dialog.getByRole("button", { name: "Add weight bracket" }).click();
  await dialog.getByLabel("Bracket 2 up to (kg)").fill("5");
  await dialog.getByLabel("Bracket 2 price (₱)").fill("350");
  await dialog.getByLabel("Preview weight (kg)").fill("3.01");
  await total(dialog, "₱350.00");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await page.getByText("Bedding Packages", { exact: true }).waitFor();

  await page.getByRole("button", { name: "Profile and demo role" }).click();
  await page.getByRole("button", { name: "Staff view" }).click();
  assert.equal(
    await page.getByRole("button", { name: "Edit Wash & Fold" }).count(),
    0,
  );
  await open(page, "orders/new", "Create new order");
  await page.locator(".customer-field select").selectOption("c-0");
  await page.getByLabel("Weight (kg)", { exact: true }).fill("1.8");
  await total(page, "₱210.00");
  await page
    .getByText("1.8 kg measured · 3 kg billable · ₱70.00/kg", { exact: true })
    .waitFor();
  await page.locator(".order-line select").first().selectOption("svc-1");
  await page.getByLabel("Weight (kg)", { exact: true }).fill("4");
  await page.getByLabel("Priority", { exact: true }).selectOption("Express");
  await total(page, "₱410.00");
  await page.getByLabel("Priority", { exact: true }).selectOption("Normal");
  await page.locator(".order-line select").first().selectOption("svc-0");
  await page.getByRole("button", { name: "Add service line" }).click();
  await page.locator(".order-line select").nth(1).selectOption("svc-6");
  await page.getByLabel("Quantity (item) · line 2", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Add service line" }).click();
  await page.locator(".order-line select").nth(2).selectOption("svc-3");
  await page.getByLabel("Quantity (item) · line 3", { exact: true }).fill("3");
  await total(page, "₱445.00");
  await page.screenshot({
    path: "test-results/mixed-quote.png",
    fullPage: true,
  });
  await page.getByLabel("Initial payment (optional)").fill("200");
  await page.getByRole("button", { name: "Create order" }).click();
  await page.getByRole("heading", { name: "LF-1076", exact: true }).waitFor();
  await page.getByText("₱245.00", { exact: true }).waitFor();
  await page.getByRole("link", { name: "Edit order" }).click();
  await page
    .getByRole("heading", { name: "Edit order", exact: true })
    .waitFor();
  assert.equal(
    await page.getByLabel("Weight (kg)", { exact: true }).isDisabled(),
    true,
  );
  await page
    .getByLabel("Special instructions (optional)")
    .fill("Keep the comforter separate");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page
    .getByText("Keep the comforter separate", { exact: true })
    .waitFor();

  await open(page, "orders", "Laundry orders");
  await page
    .getByRole("textbox", { name: "Search orders or customers" })
    .fill("+639170001000");
  await page.getByRole("link", { name: "LF-1076", exact: true }).waitFor();
  await page.getByRole("button", { name: "Profile and demo role" }).click();
  await page.getByRole("button", { name: "Admin view" }).click();
  await open(page, "services", "Services & pricing");
  await page
    .getByRole("button", { name: "Edit Wash & Fold", exact: true })
    .click();
  await dialog.getByLabel("Rate (₱)").fill("80");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await open(page, "orders/LF-1076", "LF-1076");
  assert.equal((await snapshot(page)).orders[0].total, 44500);
  await page.getByRole("link", { name: "Edit order" }).click();
  await page.getByLabel("Weight (kg)", { exact: true }).fill("5");
  await page
    .getByLabel(/Reason for adjustment/)
    .fill("Corrected after reweighing");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByText("Corrected after reweighing", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Corrected after reweighing", { exact: true }).waitFor();
  const data = await snapshot(page);
  assert.equal(data.orders[0].total, 51500);
  assert.equal(data.orders[0].lines[0].pricing.rate, 7000);
  assert.equal(data.orders[0].adjustments[0].before.total, 44500);
  assert.equal(data.orders[0].adjustments[0].after.total, 51500);
  assert.equal(
    data.payments.filter(({ orderId }) => orderId === "LF-1076").length,
    1,
  );

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  mobile.on("pageerror", (error) => errors.push(String(error)));
  await open(mobile, "services", "Services & pricing");
  await mobile
    .getByRole("button", { name: "Edit Wash & Fold", exact: true })
    .click();
  await total(mobile.locator("dialog"), "₱210.00");
  assert(
    await mobile
      .locator("dialog")
      .evaluate((node) => node.scrollWidth <= node.clientWidth),
  );
  await mobile.screenshot({ path: "test-results/pricing-mobile.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Pricing browser pass: minimum, express, brackets, mixed Staff order, deposit, phone lookup, Admin change, adjustment history, reload, and mobile pricing editor.",
  );
} finally {
  await browser.close();
}
