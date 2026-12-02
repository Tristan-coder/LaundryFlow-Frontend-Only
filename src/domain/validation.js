export const phoneKey = (p) =>
  p.replace(/\D/g, "").replace(/^63(?=9\d{9}$)/, "0");
export const newId = (prefix) =>
  prefix +
  "-" +
  (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
export const strictDate = (v) =>
  /^\d{4}-\d\d-\d\d$/.test(v || "") &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
export class ValidationError extends Error {}

export const check = (condition, message) => {
  if (!condition) throw new ValidationError(message);
};
export const boundedMoney = (n) =>
  Number.isSafeInteger(n) && n >= 0 && n <= 100000000;

export function moneyInput(value) {
  if (typeof value !== "number" && typeof value !== "string") return false;
  if (typeof value === "string" && !value.trim()) return false;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0;
}

export const clockTime = (value) =>
  /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value ?? "");
