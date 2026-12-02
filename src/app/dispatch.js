import { seed } from "../data/seed.js";
import { lookup } from "../domain/readModels.js";
import { check, newId } from "../domain/validation.js";
import { archiveCustomer, saveCustomer } from "../domain/customers.js";
import {
  advanceOrder,
  cancelOrder,
  claimOrder,
  saveOrder,
} from "../domain/orders.js";
import { isRepeatedPayment, recordPayment } from "../domain/payments.js";
import {
  saveService,
  saveSettings,
  saveStaff,
} from "../domain/administration.js";

const actions = {
  saveCustomer: { run: saveCustomer, collection: "customers" },
  archiveCustomer: { run: archiveCustomer, collection: "customers" },
  saveOrder: { run: saveOrder, collection: "orders", payments: true },
  advance: { run: advanceOrder, collection: "orders" },
  cancel: { run: cancelOrder, collection: "orders" },
  claim: { run: claimOrder, collection: "orders" },
  pay: {
    run: (input) => recordPayment({ ...input, order: input.order() }),
    payments: true,
  },
  saveService: { run: saveService, collection: "services", admin: true },
  saveStaff: { run: saveStaff, collection: "staff", admin: true },
  saveSettings: { run: saveSettings, admin: true },
  reset: { admin: true },
};

export function transact(
  previous,
  { type, data = {} },
  role = "Admin",
  now = new Date(),
) {
  check(Object.hasOwn(actions, type), "Unsupported action.");
  const { run, collection, payments, admin } = actions[type];
  check(
    !admin || role === "Admin",
    "This action requires the Admin demo role.",
  );
  if (type === "reset") return seed(now);
  if (type === "pay" && isRepeatedPayment(previous.payments, data))
    return previous;

  if (type === "saveOrder" && !data.id && data.requestId != null) {
    check(
      typeof data.requestId === "string" &&
        data.requestId.length > 0 &&
        data.requestId.length <= 100,
      "Invalid order request.",
    );
    if (previous.orders.some((row) => row.requestId === data.requestId))
      return previous;
  }

  // Update only the collection and row this command can change. Errors discard the draft.
  const state = { ...previous };
  if (collection) {
    state[collection] = previous[collection].map((row) =>
      row.id === data.id ? { ...row } : row,
    );
  }
  if (payments) state.payments = [...previous.payments];
  const timestamp = now.toISOString();
  const events = [];
  const log = (label, detail) =>
    events.push({
      id: newId("log"),
      label,
      detail,
      actor: role === "Admin" ? "Alex Reyes" : "Jamie Cruz",
      role,
      at: timestamp,
    });
  const order = () => {
    const found = lookup(state.orders, data.id);
    check(found, "Order not found.");
    return found;
  };

  run({ state, data, now, timestamp, log, order, role });
  if (events.length)
    state.activity = [...events.reverse(), ...previous.activity];
  if (payments && state.payments.length === previous.payments.length)
    state.payments = previous.payments;
  return state;
}
