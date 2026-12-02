import { balance, cents, day, METHODS, peso } from "./readModels.js";
import { boundedMoney, check, moneyInput, newId } from "./validation.js";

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
    moneyInput(p.amount) &&
      boundedMoney(amount) &&
      amount > 0 &&
      amount <= balance(s, o),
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
    ...(p.requestId ? { requestId: p.requestId } : {}),
  });
  log("Payment recorded", o.id + " · " + peso(amount) + " · " + p.method);
}

export function isRepeatedPayment(payments, request) {
  if (request.requestId == null) return false;
  check(
    typeof request.requestId === "string" &&
      request.requestId.length > 0 &&
      request.requestId.length <= 100,
    "Invalid payment request.",
  );
  const prior = payments.find(
    (payment) => payment.requestId === request.requestId,
  );
  if (!prior) return false;
  check(
    prior.orderId === request.id &&
      prior.amount === cents(request.amount) &&
      prior.method === request.method,
    "This payment request was already used.",
  );
  return true;
}
