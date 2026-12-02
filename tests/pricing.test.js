import assert from "node:assert/strict";
import test from "node:test";
import { transact } from "../src/app/dispatch.js";
import { seed } from "../src/data/seed.js";
import { balance } from "../src/domain/readModels.js";
import { reportMetrics } from "../src/domain/analytics.js";
import { orderLines } from "../src/domain/orderPricing.js";
import {
  calculatePrice,
  calculateOrderPrice,
  serviceRule,
  validateRule,
} from "../src/domain/pricing.js";
import { selectOrders } from "../src/domain/orders.js";
import { isDemoSnapshot } from "../src/services/storage/snapshot.js";

const now = new Date("2026-12-02T10:00:00Z");
const command = (state, type, data, role = "Admin") =>
  transact(state, { type, data }, role, now);
const orderData = {
  customerId: "c-0",
  received: "2026-12-02",
  pickup: "2026-12-04",
  priority: "Normal",
  discount: 0,
  requestId: "test-order",
  lines: [
    { id: "bag", serviceId: "svc-0", quantity: 4 },
    { id: "comforter", serviceId: "svc-6", quantity: 1 },
    { id: "shirts", serviceId: "svc-3", quantity: 3 },
  ],
};
const rateForm = {
  model: "kg",
  rate: "80",
  minimumType: "weight",
  minimumWeight: "3",
  minimumCharge: 0,
  rounding: "exact",
  surcharge: "0",
  brackets: [],
};

test("5 kg is ₱350; 1.8 kg yields 3 kg billable and ₱210; 4 kg express yields ₱410", () => {
  const { services, settings } = seed(now);
  const rule = serviceRule(services[0]);
  assert.equal(calculatePrice(rule, 5).total, 35000);
  assert.deepEqual(calculatePrice(rule, 1.8), {
    actual: 1.8,
    billable: 3,
    base: 21000,
    surcharge: 0,
    total: 21000,
    bracketLimit: null,
  });
  const washing = calculatePrice(serviceRule(services[1]), 4);
  assert.equal(
    calculateOrderPrice([washing], settings.express, "fixed", 0).total,
    41000,
  );
});

test("rounds up exactly across half and whole kg boundaries and separates money minimums", () => {
  const rule = serviceRule(seed(now).services[0]);
  const half = { ...rule, rounding: "half", minimumWeight: 0 };
  assert.equal(calculatePrice(half, 3.01).billable, 3.5);
  assert.equal(calculatePrice(half, 3.5).billable, 3.5);
  assert.equal(calculatePrice({ ...half, rounding: "whole" }, 3.5).billable, 4);
  const moneyMin = { ...half, rounding: "exact", minimumCharge: 20000 };
  assert.equal(calculatePrice(moneyMin, 1).billable, 1);
  assert.equal(calculatePrice(moneyMin, 1).total, 20000);
  assert.throws(
    () => validateRule({ ...rule, minimumCharge: 20000 }),
    /not both/,
  );
});

test("bracket ceilings are inclusive, oversize rejects, and flat charges and loads enforce their units", () => {
  const bracket = {
    model: "bracket",
    brackets: [
      { limit: 3, price: 21000 },
      { limit: 5, price: 35000 },
    ],
    minimumWeight: 0,
    minimumCharge: 0,
    rate: 0,
    rounding: "exact",
    surcharge: 0,
  };
  assert.equal(calculatePrice(bracket, 3).total, 21000);
  assert.equal(calculatePrice(bracket, 3.01).total, 35000);
  assert.equal(calculatePrice(bracket, 5).bracketLimit, 5);
  assert.throws(() => calculatePrice(bracket, 5.01), /largest bracket/);
  assert.throws(
    () => validateRule({ ...bracket, minimumWeight: 3 }),
    /cannot be combined/,
  );
  assert.throws(
    () =>
      validateRule({ ...bracket, brackets: [...bracket.brackets].reverse() }),
    /must increase/,
  );
  const load = serviceRule(seed(now).services[4]);
  assert.equal(calculatePrice(load, 2).total, 36000);
  assert.throws(() => calculatePrice(load, 1.5), /valid positive quantity/);
  const flat = { ...load, model: "order" };
  assert.equal(calculatePrice(flat, 1).total, 18000);
  assert.throws(() => calculatePrice(flat, 2), /valid positive quantity/);
});

test("mixed Staff order totals ₱445, persists line snapshots, distinct stages, deposit, and phone lookup", () => {
  const first = seed(now);
  const created = command(
    first,
    "saveOrder",
    { ...orderData, initialPayment: 200, method: "Cash" },
    "Staff",
  );
  const order = created.orders[0];
  assert.throws(
    () => command(first, "saveOrder", { ...orderData, discount: 1 }, "Staff"),
    /Admin must authorize discounts/,
  );
  assert.deepEqual(
    order.lines.map((line) => line.total),
    [28000, 12000, 4500],
  );
  assert.deepEqual(order.steps, ["Washing", "Drying", "Folding / Ironing"]);
  assert.equal(order.total, 44500);
  assert.equal(balance(created, order), 24500);
  assert.equal(
    selectOrders(created.orders, created.customers, {
      query: "+639170001000",
      status: "",
      sort: "new",
    })[0].id,
    order.id,
  );
  assert.equal(
    selectOrders(created.orders, created.customers, {
      query: "Comforter",
      status: "",
      sort: "new",
    })[0].id,
    order.id,
  );
  assert.equal(
    reportMetrics(created.orders, created.payments, 1, now).popular.find(
      (entry) => entry.name === "Comforter",
    ).count,
    1,
  );
  assert(isDemoSnapshot(JSON.parse(JSON.stringify(created))));
  assert.equal(
    command(
      created,
      "saveOrder",
      { ...orderData, initialPayment: 200, method: "Cash" },
      "Staff",
    ),
    created,
  );
});

test("changing the catalog only affects new lines; adjustments require Admin and a reason", () => {
  const created = command(seed(now), "saveOrder", orderData, "Staff");
  const order = created.orders[0];
  const updatedCatalog = command(created, "saveService", {
    id: "svc-0",
    name: "Wash & Fold",
    steps: order.steps,
    available: true,
    pricing: rateForm,
  });
  const update = { ...orderData, id: order.id, notes: "Notes only" };
  const notes = command(updatedCatalog, "saveOrder", update, "Staff");
  assert.equal(notes.orders[0].total, 44500);
  assert.equal(notes.orders[0].adjustments, undefined);
  const newSingle = command(notes, "saveOrder", {
    ...orderData,
    requestId: "second",
    lines: [orderData.lines[0]],
  });
  assert.equal(newSingle.orders[0].total, 32000);
  const correction = {
    ...update,
    lines: [
      { ...orderData.lines[0], quantity: 5 },
      ...orderData.lines.slice(1),
    ],
  };
  assert.throws(
    () => command(notes, "saveOrder", correction),
    /Enter a reason/,
  );
  assert.throws(
    () =>
      command(
        notes,
        "saveOrder",
        { ...correction, adjustmentReason: "Reweighed" },
        "Staff",
      ),
    /Admin must authorize/,
  );
  const amended = command(notes, "saveOrder", {
    ...correction,
    adjustmentReason: "Reweighed first bag",
  });
  assert.equal(amended.orders[0].total, 51500);
  assert.equal(amended.orders[0].adjustments[0].before.total, 44500);
  assert.equal(amended.orders[0].adjustments[0].after.total, 51500);
  assert(isDemoSnapshot(JSON.parse(JSON.stringify(amended))));
  const advancing = command(amended, "advance", { id: order.id });
  assert.throws(
    () =>
      command(advancing, "saveOrder", {
        ...update,
        lines: [correction.lines[0]],
        adjustmentReason: "Remove lines",
      }),
    /Services cannot change/,
  );
});

test("service surcharge and express apply once as configured, with validated fixed and percentage discounts", () => {
  const rule = serviceRule(seed(now).services[0]);
  const line = calculatePrice({ ...rule, surcharge: 2500 }, 5);
  const quote = calculateOrderPrice([line], 5000, "percent", "10");
  assert.deepEqual(quote, {
    base: 35000,
    serviceFees: 2500,
    fee: 5000,
    discount: 4250,
    discountMode: "percent",
    discountValue: 1000,
    total: 38250,
  });
  assert.throws(
    () => calculateOrderPrice([line], 0, "percent", 100.01),
    /between 0 and 100/,
  );
  assert.throws(
    () => calculateOrderPrice([line], 0, "fixed", 500),
    /cannot exceed/,
  );
  assert.throws(
    () => calculateOrderPrice([line], 0, "fixed", 0.001),
    /at most two decimal/,
  );
});

test("replayed partial payment does not debit twice or add another history entry", () => {
  const original = command(seed(now), "saveOrder", orderData);
  const pay = {
    id: original.orders[0].id,
    amount: "100",
    method: "Cash",
    requestId: "payment-test",
  };
  const first = command(original, "pay", pay);
  assert.equal(command(first, "pay", pay), first);
  assert.equal(balance(first, first.orders[0]), 34500);
  assert.throws(
    () => command(first, "pay", { ...pay, amount: "101" }),
    /already used/,
  );
  assert.equal(
    command(first, "pay", { ...pay, requestId: "another" }).payments.length,
    original.payments.length + 2,
  );
});

test("opens legacy snapshots without repricing and rejects malformed nested quotes", () => {
  const previous = seed(now);
  previous.services.pop();
  delete previous.services[0].pricing;
  assert(isDemoSnapshot(previous));
  const oldOrder = previous.orders.find(
    (order) => order.serviceId === "svc-0" && order.status === "Received",
  );
  previous.services[0].rate = 12000;
  const line = orderLines(oldOrder)[0];
  const next = command(
    previous,
    "saveOrder",
    {
      ...oldOrder,
      lines: [
        { id: line.id, serviceId: line.serviceId, quantity: line.actual },
      ],
      discount: oldOrder.discount / 100,
    },
    "Staff",
  );
  assert.equal(
    next.orders.find((order) => order.id === oldOrder.id).total,
    oldOrder.total,
  );
  const malformed = structuredClone(next);
  malformed.orders.find((order) => order.id === oldOrder.id).lines[0].pricing =
    null;
  assert(!isDemoSnapshot(malformed));
});
