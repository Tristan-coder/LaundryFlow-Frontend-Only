import assert from "node:assert/strict";
import test from "node:test";
import { transact } from "../src/app/dispatch.js";
import { seed } from "../src/data/seed.js";
import {
  dashboardMetrics,
  reportMetrics,
  revenueSeries,
} from "../src/domain/analytics.js";
import { selectOrders } from "../src/domain/orders.js";
import { createRepository } from "../src/services/storage/repository.js";

const now = new Date("2026-12-02T16:01:00Z"); // Already the next calendar day in Manila.
const run = (state, type, data) =>
  transact(state, { type, data }, "Admin", now);
const orders = [
  {
    id: "a",
    received: "2026-12-03",
    pickup: "2026-12-04",
    status: "Received",
    total: 10000,
    serviceName: "Wash",
  },
  {
    id: "b",
    received: "2026-12-02",
    pickup: "2026-12-02",
    status: "Ready for Pickup",
    total: 15000,
    serviceName: "Dry",
  },
  {
    id: "c",
    received: "2026-12-03",
    pickup: "2026-12-03",
    status: "Cancelled",
    total: 9999,
    serviceName: "Dry",
  },
  {
    id: "d",
    received: "2026-12-02",
    pickup: "2026-12-02",
    status: "Claimed",
    total: 1000,
    serviceName: "Wash",
  },
];
const payments = [
  { orderId: "a", amount: 2000, day: "2026-12-03" },
  { orderId: "b", amount: 3000, day: "2026-12-02" },
  { orderId: "d", amount: 1000, day: "2026-12-02" },
];

test("dashboard metrics use Manila dates and exclude closed orders from overdue alerts", () => {
  const metrics = dashboardMetrics(orders, payments, now);
  assert.deepEqual(metrics, {
    today: "2026-12-03",
    receivedToday: 2,
    awaiting: 1,
    processing: 0,
    ready: 1,
    paymentCount: 1,
    sales: 2000,
    alerts: [orders[1]],
  });
  assert.deepEqual(revenueSeries(payments, 3, now), [
    { date: "2026-12-01", amount: 0 },
    { date: "2026-12-02", amount: 4000 },
    { date: "2026-12-03", amount: 2000 },
  ]);
});

test("reports apply the date window to revenue and retain older payments for balances", () => {
  const beforeWindow = { orderId: "a", amount: 500, day: "2026-12-01" };
  const metrics = reportMetrics(orders, [...payments, beforeWindow], 2, now);
  assert.equal(metrics.amount, 6000);
  assert.equal(metrics.paymentCount, 3);
  assert.equal(metrics.out, 19500);
  assert.equal(metrics.outstanding(orders[0]), 7500);
  assert.deepEqual(
    metrics.popular.map(({ name, count }) => [name, count]),
    [
      ["Wash", 2],
      ["Dry", 1],
    ],
  );
  assert.equal(metrics.claimed, 1);
});

test("order selection searches by customer and leaves source ordering untouched", () => {
  const state = seed(now);
  const original = [...state.orders];
  const results = selectOrders(state.orders, state.customers, {
    query: " Maria Santos ",
    status: "",
    sort: "total",
  });
  assert.equal(results.length, 3);
  assert(results.every((order) => order.customerId === "c-0"));
  assert(results[0].total >= results[1].total);
  assert.deepEqual(state.orders, original);
});

test("commands preserve untouched references and failed initial payments commit nothing", () => {
  const state = seed(now);
  const previous = structuredClone(state);
  const order = {
    customerId: "c-0",
    serviceId: "svc-0",
    quantity: 5,
    discount: "",
    priority: "Express",
    received: "2026-12-03",
    pickup: "2026-12-04",
    initialPayment: 500,
    method: "Cash",
  };
  assert.throws(() => run(state, "saveOrder", order), /outstanding balance/);
  assert.deepEqual(state, previous);
  const result = run(state, "saveOrder", { ...order, initialPayment: 200 });
  assert.equal(result.orders[0].total, 40000);
  assert.equal(result.payments[0].amount, 20000);
  assert.equal(result.activity[0].label, "Payment recorded");
  assert.equal(result.activity[1].label, "Order created");
  assert.equal(result.customers, state.customers);
  assert.equal(result.services, state.services);
  assert.equal(result.orders[1], state.orders[0]);
  assert.deepEqual(state, previous);
});

test("validation rejects missing records, blank prices, negative sub-cent prices, and invalid clock times", () => {
  const state = seed(now);
  const service = { name: "Test", unit: "kg", rate: 0, min: 0 };
  assert.throws(
    () => run(state, "saveService", { ...service, id: "missing" }),
    /Service not found/,
  );
  assert.throws(
    () => run(state, "saveService", { ...service, rate: "" }),
    /valid prices/,
  );
  assert.throws(
    () => run(state, "saveService", { ...service, min: -0.001 }),
    /valid prices/,
  );
  assert.throws(
    () => run(state, "saveSettings", { ...state.settings, closes: "29:00" }),
    /Closing time/,
  );
  assert.throws(
    () =>
      run(state, "saveOrder", { customerId: "missing", serviceId: "svc-0" }),
    /active customer/,
  );
  assert.throws(
    () =>
      run(state, "saveOrder", {
        customerId: "c-0",
        serviceId: "missing",
        received: "2026-12-03",
        pickup: "2026-12-04",
        priority: "Normal",
      }),
    /available service/,
  );
  assert.throws(() => run(state, "constructor", {}), /Unsupported action/);
  assert.doesNotThrow(() => run(state, "saveService", service));
});

test("repository accepts a v1 snapshot and does not clobber invalid or foreign versions at startup", () => {
  const state = seed(now);
  const original = JSON.stringify(state);
  let stored = original;
  const store = {
    getItem: (key) => {
      assert.equal(key, "laundryflow.v1");
      return stored;
    },
    setItem: (key, value) => {
      assert.equal(key, "laundryflow.v1");
      stored = value;
    },
  };
  const repository = createRepository(store, () => seed(now));
  assert.deepEqual(repository.load(), { state, warning: "" });
  assert.equal(stored, original);
  for (const invalid of [
    "{",
    "null",
    JSON.stringify({ ...state, schema: 2 }),
    JSON.stringify({ ...state, orders: [null] }),
  ]) {
    stored = invalid;
    assert.match(repository.load().warning, /could not be read/);
    assert.equal(stored, invalid);
  }
  stored = null;
  assert.equal(repository.load().warning, "");
  assert.equal(stored, original);
});

test("repository handles read and initial write failures as recoverable warnings", () => {
  const blocked = () => {
    throw Error("Storage is blocked");
  };
  for (const getItem of [blocked, () => null]) {
    const repository = createRepository({ getItem, setItem: blocked });
    assert.match(repository.load().warning, /unavailable/);
    assert.equal(repository.load().state.orders.length, 75);
  }
});
