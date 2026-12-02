export const STATUS = [
  "Received",
  "Washing",
  "Drying",
  "Folding / Ironing",
  "Ready for Pickup",
  "Claimed",
  "Cancelled",
];
export const METHODS = ["Cash", "GCash", "Bank Transfer"];
const zone = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const day = (offset = 0, date = new Date()) =>
  zone.format(new Date(+date + offset * 86400000));
const dateFormatters = new Map();
const defaultDateOptions = { month: "short", day: "numeric", year: "numeric" };

export function displayDate(key, options = defaultDateOptions) {
  if (!key) return "—";
  const date = new Date(key + "T12:00:00Z");
  if (!Number.isFinite(+date)) return "—";
  const signature = JSON.stringify(options);
  if (!dateFormatters.has(signature)) {
    dateFormatters.set(
      signature,
      new Intl.DateTimeFormat("en-PH", { ...options, timeZone: "UTC" }),
    );
  }
  return dateFormatters.get(signature).format(date);
}

const moneyFormatters = new Map();
export function peso(amount, decimal = true, format = "symbol") {
  const key = format + ":" + decimal;
  if (!moneyFormatters.has(key)) {
    moneyFormatters.set(
      key,
      new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        currencyDisplay: format === "code" ? "code" : "narrowSymbol",
        maximumFractionDigits: decimal ? 2 : 0,
        minimumFractionDigits: decimal ? 2 : 0,
      }),
    );
  }
  return moneyFormatters.get(key).format(amount / 100);
}
export const cents = (value) => Math.round(Number(value) * 100);
export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0] || "")
    .join("")
    .toUpperCase();
export const lookup = (rows, id) => rows.find((row) => row.id === id);
export const active = (o) => !["Claimed", "Cancelled"].includes(o.status);
export const overdue = (o) => active(o) && o.pickup < day();
export const sum = (rows, value) => rows.reduce((n, x) => n + value(x), 0);
export const paid = (state, id) =>
  state.payments.reduce(
    (total, payment) => total + (payment.orderId === id ? payment.amount : 0),
    0,
  );
export const balance = (state, order) =>
  Math.max(0, order.total - paid(state, order.id));
export function paymentStatus(state, order) {
  const amount = paid(state, order.id);
  return amount >= order.total ? "Paid" : amount ? "Partial" : "Unpaid";
}
export function charge({ quantity, rate, min = 0, fee = 0, discount = 0 }) {
  const base = Math.max(Math.round(Number(quantity || 0) * rate), min);
  return { base, fee, discount, total: Math.max(0, base + fee - discount) };
}
export const stages = (o) => [
  "Received",
  ...o.steps,
  "Ready for Pickup",
  "Claimed",
];
export function nextStage(order) {
  if (!active(order)) return undefined;
  const workflow = stages(order);
  return workflow[workflow.indexOf(order.status) + 1];
}
export function search(query, ...fields) {
  const needle = query.trim().toLowerCase();
  return fields.some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(needle),
  );
}
