import {
  active,
  balance,
  cents,
  charge,
  day,
  lookup,
  nextStage,
  paid,
  overdue,
  search,
} from "./readModels.js";
import { check, strictDate, boundedMoney, moneyInput } from "./validation.js";
import { recordPayment } from "./payments.js";

export function nextOrderId(counter) {
  return "LF-" + String(counter).padStart(4, "0");
}

export function orderFee(priority, previousOrder, defaultExpressFee) {
  if (priority !== "Express") return 0;
  return previousOrder?.priority === "Express"
    ? previousOrder.fee
    : defaultExpressFee;
}

export function selectOrders(orders, customers, { query, status, sort }) {
  const names = new Map(customers.map(({ id, name }) => [id, name]));
  const sorters = {
    pickup: (a, b) => a.pickup.localeCompare(b.pickup),
    total: (a, b) => b.total - a.total,
    old: (a, b) => a.createdAt.localeCompare(b.createdAt),
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  return orders
    .filter(
      (order) =>
        (!status ||
          (status === "Overdue" ? overdue(order) : order.status === status)) &&
        search(query, order.id, order.serviceName, names.get(order.customerId)),
    )
    .sort(Object.hasOwn(sorters, sort) ? sorters[sort] : sorters.new);
}

export function saveOrder({ state: s, data, order, log, now, timestamp }) {
  const old = data.id ? order() : null,
    svc = lookup(s.services, data.serviceId),
    c = lookup(s.customers, data.customerId);
  check(!old || active(old), "Closed orders cannot be edited.");
  check(
    c && (!c.archived || old?.customerId === c.id),
    "Select an active customer.",
  );
  check(
    svc && (svc.available || old?.serviceId === svc.id),
    "Select an available service.",
  );
  check(
    !old || old.status === "Received" || old.serviceId === svc.id,
    "The service cannot be changed after processing starts.",
  );
  check(
    strictDate(data.received) &&
      strictDate(data.pickup) &&
      data.received <= data.pickup,
    "Pickup cannot precede the received date.",
  );
  check(
    data.priority === "Normal" || data.priority === "Express",
    "Select a valid priority.",
  );
  const snap =
    old?.serviceId === svc.id
      ? old
      : {
          rate: svc.rate,
          min: svc.min,
          unit: svc.unit,
          serviceName: svc.name,
          steps: svc.steps,
        };
  const quantity = Number(data.quantity),
    discount = cents(data.discount || 0);
  check(
    Number.isFinite(quantity) &&
      quantity > 0 &&
      quantity <= 10000 &&
      (snap.unit === "kg"
        ? Math.abs(quantity * 100 - Math.round(quantity * 100)) < 1e-7
        : Number.isInteger(quantity)),
    "Enter a valid positive quantity for the selected unit.",
  );
  const fee = orderFee(data.priority, old, s.settings.express);
  const base = charge({ quantity, rate: snap.rate, min: snap.min, fee });
  check(
    moneyInput(data.discount === "" ? 0 : (data.discount ?? 0)) &&
      boundedMoney(discount) &&
      discount <= base.total,
    "Discount cannot exceed the charge.",
  );
  const total = base.total - discount;
  check(
    !old || total >= paid(s, old.id),
    "The new total cannot be lower than payments already recorded.",
  );
  const o = {
    id: old?.id ?? nextOrderId(s.counter++),
    customerId: c.id,
    serviceId: svc.id,
    serviceName: snap.serviceName,
    steps: snap.steps,
    rate: snap.rate,
    min: snap.min,
    unit: snap.unit,
    quantity,
    fee,
    discount,
    total,
    received: data.received,
    pickup: data.pickup,
    priority: data.priority,
    notes: data.notes?.trim() || "",
    status: old?.status ?? "Received",
    claimedAt: old?.claimedAt ?? null,
    createdAt: old?.createdAt ?? timestamp,
  };
  if (old) Object.assign(old, o);
  else s.orders.unshift(o);
  log(old ? "Order updated" : "Order created", o.id + " · " + c.name);
  if (!old && data.initialPayment != null && data.initialPayment !== "") {
    const amount = Number(data.initialPayment);
    check(
      Number.isFinite(amount) && amount >= 0,
      "Enter a valid initial payment.",
    );
    if (amount > 0)
      recordPayment({
        state: s,
        order: o,
        data: { amount, method: data.method },
        timestamp,
        now,
        log,
      });
  }
}
export function advanceOrder({ order, log }) {
  const o = order();
  const next = nextStage(o);
  check(next && next !== "Claimed", "No next processing stage.");
  o.status = next;
  log("Status updated", o.id + " · " + next);
}
export function cancelOrder({ order, data, log }) {
  const o = order();
  check(active(o), "This order is already closed.");
  check(data.confirmed, "Confirm cancellation first.");
  o.status = "Cancelled";
  log("Order cancelled", o.id);
}
export function claimOrder({ state: s, order, log, now, data }) {
  const o = order();
  check(o.status === "Ready for Pickup", "Only ready orders can be claimed.");
  check(
    !balance(s, o) || data.confirmed,
    "Confirm the remaining balance before claiming.",
  );
  o.status = "Claimed";
  o.claimedAt = day(0, now);
  log("Order claimed", o.id);
}
