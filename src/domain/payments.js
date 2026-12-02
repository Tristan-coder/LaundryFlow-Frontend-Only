import { balance, cents, day, METHODS, peso } from "./readModels.js";
import { boundedMoney, check, newId } from "./validation.js";

export function recordPayment({
  state: s,
  order: o,
  data: p,
  timestamp,
  now,
  log,
}) {
  const amount = cents(p.amount);
  check(o.status !== "Cancelled", "Cancelled orders cannot accept payments.");
  check(
    boundedMoney(amount) && amount > 0 && amount <= balance(s, o),
    "Enter an amount above zero and no more than the outstanding balance.",
  );
  check(METHODS.includes(p.method), "Choose a valid payment method.");
  s.payments.unshift({
    id: newId("RCPT"),
    orderId: o.id,
    amount,
    method: p.method,
    at: timestamp,
    day: day(0, now),
  });
  log("Payment recorded", o.id + " · " + peso(amount) + " · " + p.method);
}
