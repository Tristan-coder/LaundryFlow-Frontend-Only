import {
  active,
  balance,
  day,
  lookup,
  nextStage,
  paid,
  overdue,
  search,
} from "./readModels.js";
import { check, strictDate, moneyInput, phoneKey } from "./validation.js";
import {
  orderLines,
  priceChanged,
  priceOrderLines,
  snapshotQuote,
  structureChanged,
  summarizeQuote,
} from "./orderPricing.js";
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

export function matchesOrder(query, order, customer) {
  const phone = customer?.phone ?? "";
  const byPhone =
    /^[+\d ().-]+$/.test(query.trim()) &&
    /\d/.test(query) &&
    phoneKey(phone).includes(phoneKey(query));
  return (
    byPhone ||
    search(
      query,
      order.id,
      order.serviceName,
      customer?.name,
      ...(order.lines ?? []).map((line) => line.serviceName),
    )
  );
}

export function selectOrders(orders, customers, { query, status, sort }) {
  const customersById = new Map(
    customers.map((customer) => [customer.id, customer]),
  );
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
        matchesOrder(query, order, customersById.get(order.customerId)),
    )
    .sort(Object.hasOwn(sorters, sort) ? sorters[sort] : sorters.new);
}

export function saveOrder({ state, data, order, log, now, timestamp, role }) {
  const previous = data.id ? order() : null;
  const customer = lookup(state.customers, data.customerId);
  check(!previous || active(previous), "Closed orders cannot be edited.");
  check(
    customer && (!customer.archived || previous?.customerId === customer.id),
    "Select an active customer.",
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

  const items = data.lines ?? [
    {
      id: previous ? orderLines(previous)[0].id : "line-1",
      serviceId: data.serviceId,
      quantity: data.quantity,
    },
  ];
  const lines = priceOrderLines(items, state.services, previous);
  check(
    !previous ||
      previous.status === "Received" ||
      !structureChanged(orderLines(previous), lines),
    "Services cannot change after processing starts.",
  );
  const fee = orderFee(data.priority, previous, state.settings.express);
  const quote = summarizeQuote(
    lines,
    fee,
    data.discountMode ?? "fixed",
    data.discount === "" ? 0 : (data.discount ?? 0),
  );
  check(
    previous || role === "Admin" || quote.discount === 0,
    "An Admin must authorize discounts.",
  );
  const adjusted = priceChanged(previous, quote);
  const reason = data.adjustmentReason?.trim() || "";
  if (adjusted) {
    check(
      role === "Admin",
      "An Admin must authorize changes to a confirmed quote.",
    );
    check(
      reason.length >= 3 && reason.length <= 250,
      "Enter a reason for this price or quantity adjustment (3–250 characters).",
    );
  }
  check(
    !previous || quote.total >= paid(state, previous.id),
    "The new total cannot be lower than payments already recorded.",
  );
  const first = lines[0];
  const row = {
    id: previous?.id ?? nextOrderId(state.counter++),
    customerId: customer.id,
    serviceId: first.serviceId,
    serviceName:
      lines.length === 1
        ? first.serviceName
        : first.serviceName + " + " + (lines.length - 1) + " more",
    steps:
      previous && previous.status !== "Received" ? previous.steps : quote.steps,
    rate: first.pricing.rate,
    min: first.pricing.minimumCharge,
    unit: first.unit,
    quantity: first.actual,
    lines,
    ...(!previous && data.requestId ? { requestId: data.requestId } : {}),
    fee,
    discount: quote.discount,
    discountMode: quote.discountMode,
    discountValue: quote.discountValue,
    total: quote.total,
    received: data.received,
    pickup: data.pickup,
    priority: data.priority,
    notes: data.notes?.trim() || "",
    status: previous?.status ?? "Received",
    claimedAt: previous?.claimedAt ?? null,
    createdAt: previous?.createdAt ?? timestamp,
  };
  if (adjusted) {
    row.adjustments = [
      ...(previous.adjustments ?? []),
      {
        at: timestamp,
        reason,
        before: snapshotQuote(previous),
        after: snapshotQuote(row),
      },
    ];
  }
  if (previous) Object.assign(previous, row);
  else state.orders.unshift(row);
  log(
    previous ? "Order updated" : "Order created",
    row.id + " · " + customer.name,
  );
  if (adjusted) log("Quote adjusted", row.id + " · " + reason);
  if (!previous && data.initialPayment != null && data.initialPayment !== "") {
    check(moneyInput(data.initialPayment), "Enter a valid initial payment.");
    if (Number(data.initialPayment) > 0)
      recordPayment({
        state,
        order: row,
        data: { amount: data.initialPayment, method: data.method },
        timestamp,
        now,
        log,
      });
  }
}
export function advanceOrder({ order, log, data }) {
  const o = order();
  check(
    data.expectedStatus == null || data.expectedStatus === o.status,
    "This order already moved to a different stage.",
  );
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
