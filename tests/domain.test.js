import test from "node:test";
import assert from "node:assert/strict";
import {
  balance,
  charge,
  day,
  nextStage,
  paid,
  paymentStatus,
} from "../src/domain/readModels.js";
import { createRepository } from "../src/services/storage/repository.js";
import { csvCell } from "../src/lib/csv.js";
import { seed } from "../src/data/seed.js";
import { transact } from "../src/app/dispatch.js";
const now = new Date("2026-12-02T13:30:00Z");
const action = (s, type, data, role = "Admin") =>
  transact(s, { type, data }, role, now);
const newOrder = {
  customerId: "c-0",
  serviceId: "svc-0",
  quantity: 5,
  discount: 0,
  priority: "Normal",
  received: day(0, now),
  pickup: day(2, now),
};
test("demo volumes and Manila day", () => {
  const s = seed(now);
  assert.deepEqual(
    ["customers", "orders", "services", "staff", "payments", "activity"].map(
      (k) => s[k].length,
    ),
    [30, 75, 7, 4, 50, 100],
  );
  assert.equal(day(0, new Date("2026-12-02T17:00:00Z")), "2026-12-03");
});
test("pricing applies fee, minimum, and discount in integer centavos", () => {
  assert.equal(
    charge({ quantity: 5, rate: 7000, fee: 5000, discount: 1500 }).total,
    38500,
  );
  assert.equal(charge({ quantity: 1, rate: 7000, min: 14000 }).total, 14000);
});
test("order and payment status are independent; overpayment rejected", () => {
  let s = action(
    seed(now),
    "saveOrder",
    { ...newOrder, initialPayment: 200, method: "Cash" },
    "Staff",
  );
  let o = s.orders[0];
  assert.equal(o.total, 35000);
  assert.equal(o.status, "Received");
  assert.equal(paymentStatus(s, o), "Partial");
  assert.equal(balance(s, o), 15000);
  assert.throws(
    () => action(s, "pay", { id: o.id, amount: 150.01, method: "GCash" }),
    /balance/,
  );
  s = action(s, "pay", { id: o.id, amount: 150, method: "GCash" });
  assert.equal(paid(s, o.id), 35000);
  assert.equal(paymentStatus(s, o), "Paid");
  assert.equal(s.orders[0].status, "Received");
});
test("processing follows service-specific stages; claim forces balance confirmation", () => {
  let s = action(seed(now), "saveOrder", { ...newOrder, serviceId: "svc-2" });
  const id = s.orders[0].id;
  assert.equal(nextStage(s.orders[0]), "Drying");
  assert.throws(
    () => action(s, "claim", { id, confirmed: true }),
    /Only ready/,
  );
  s = action(action(s, "advance", { id }), "advance", { id });
  assert.equal(s.orders[0].status, "Ready for Pickup");
  assert.throws(() => action(s, "claim", { id }), /remaining balance/);
  s = action(s, "claim", { id, confirmed: true }, "Staff");
  assert.equal(s.orders[0].status, "Claimed");
  assert.equal(s.orders[0].claimedAt, day(0, now));
});
test("older pickup, invalid quantity and unconfirmed cancellation fail", () => {
  const s = seed(now);
  assert.throws(
    () => action(s, "saveOrder", { ...newOrder, pickup: day(-1, now) }),
    /precede/,
  );
  assert.throws(
    () => action(s, "saveOrder", { ...newOrder, quantity: -1 }),
    /quantity/,
  );
  assert.throws(
    () => action(s, "cancel", { id: s.orders[0].id }),
    /Confirm cancellation/,
  );
});
test("history survives customer archival and pricing changes", () => {
  let s = action(seed(now), "saveOrder", newOrder);
  const id = s.orders[0].id;
  const original = s.services[0];
  assert.throws(
    () => action(s, "saveService", { ...original, rate: 80, min: 0 }, "Staff"),
    /Admin/,
  );
  s = action(s, "saveService", { ...original, rate: 80, min: 0 });
  s = action(s, "saveOrder", {
    ...newOrder,
    id,
    quantity: 6,
    adjustmentReason: "Reweighed bag",
  });
  assert.equal(s.orders[0].total, 42000);
  s = action(s, "archiveCustomer", { id: "c-0" });
  assert.equal(s.orders[0].customerId, "c-0");
  assert.equal(s.customers.find((c) => c.id === "c-0").archived, true);
  assert.throws(() => action(s, "saveOrder", newOrder), /active customer/);
});
test("duplicate normalized mobile numbers are blocked", () => {
  assert.throws(
    () =>
      action(seed(now), "saveCustomer", {
        name: "Other User",
        phone: "+63 917 000 1000",
      }),
    /already belongs/,
  );
});
test("repository persists browser records and handles write errors", () => {
  const map = new Map();
  const repo = createRepository({
    getItem: (k) => map.get(k),
    setItem: (k, v) => map.set(k, v),
  });
  const { state } = repo.load();
  state.orders.shift();
  assert.equal(repo.save(state), true);
  assert.equal(repo.load().state.orders.length, 74);
  assert.equal(
    createRepository({
      setItem: () => {
        throw Error();
      },
    }).save(state),
    false,
  );
  assert.equal(csvCell("=1+2"), '"\'=1+2"');
});
