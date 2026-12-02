import { validateRule } from "../../domain/pricing.js";
import { METHODS, STATUS } from "../../domain/readModels.js";
import { strictDate } from "../../domain/validation.js";

const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const strings = (record, keys) =>
  keys.every((key) => typeof record[key] === "string");
const integers = (record, keys) =>
  keys.every((key) => Number.isSafeInteger(record[key]) && record[key] >= 0);
const bool = (record, key) => typeof record[key] === "boolean";
const stages = (record) =>
  Array.isArray(record.steps) &&
  record.steps.every((stage) => STATUS.slice(1, 4).includes(stage));
const timestamp = (value) =>
  typeof value === "string" && Number.isFinite(Date.parse(value));
const records = (value, valid) =>
  Array.isArray(value) &&
  value.every(
    (row) => object(row) && typeof row.id === "string" && valid(row),
  ) &&
  new Set(value.map(({ id }) => id)).size === value.length;

function pricingRule(value, legacy = false) {
  if (!object(value)) return false;
  try {
    validateRule(
      legacy && value.model !== "kg" ? { ...value, minimumCharge: 0 } : value,
    );
    return true;
  } catch {
    return false;
  }
}

const validLines = (lines) =>
  records(
    lines,
    (line) =>
      strings(line, ["serviceId", "serviceName", "unit"]) &&
      stages(line) &&
      bool(line, "legacy") &&
      pricingRule(line.pricing, line.legacy) &&
      [line.actual, line.billable].every(
        (value) => Number.isFinite(value) && value > 0,
      ) &&
      integers(line, ["base", "surcharge", "total"]) &&
      (line.bracketLimit === null ||
        (Number.isFinite(line.bracketLimit) && line.bracketLimit > 0)),
  ) &&
  lines.length > 0 &&
  lines.length <= 20;

const validDiscount = (quote) =>
  ["fixed", "percent"].includes(quote.discountMode) &&
  integers(quote, ["discountValue"]) &&
  (quote.discountMode !== "percent" || quote.discountValue <= 10000);

const validQuote = (quote) =>
  object(quote) &&
  validLines(quote.lines) &&
  integers(quote, ["total", "fee", "discount"]) &&
  validDiscount(quote);

const validAdjustments = (value) =>
  Array.isArray(value) &&
  value.every(
    (entry) =>
      object(entry) &&
      strings(entry, ["reason"]) &&
      timestamp(entry.at) &&
      validQuote(entry.before) &&
      validQuote(entry.after),
  );

export function isDemoSnapshot(value) {
  if (!object(value) || value.schema !== 1 || !integers(value, ["counter"]))
    return false;
  const { settings } = value;
  return (
    object(settings) &&
    strings(settings, [
      "business",
      "contact",
      "address",
      "opens",
      "closes",
      "defaultService",
    ]) &&
    integers(settings, ["express"]) &&
    ["symbol", "code"].includes(settings.currencyDisplay) &&
    records(
      value.orders,
      (row) =>
        strings(row, [
          "customerId",
          "serviceId",
          "serviceName",
          "unit",
          "priority",
          "notes",
        ]) &&
        integers(row, ["rate", "min", "fee", "discount", "total"]) &&
        STATUS.includes(row.status) &&
        stages(row) &&
        Number.isFinite(row.quantity) &&
        row.quantity > 0 &&
        strictDate(row.received) &&
        strictDate(row.pickup) &&
        timestamp(row.createdAt) &&
        (row.claimedAt === null || strictDate(row.claimedAt)) &&
        (row.lines === undefined || validQuote(row)) &&
        (row.adjustments === undefined || validAdjustments(row.adjustments)),
    ) &&
    records(
      value.customers,
      (row) =>
        strings(row, ["name", "phone", "address"]) &&
        strictDate(row.since) &&
        bool(row, "archived"),
    ) &&
    records(
      value.services,
      (row) =>
        strings(row, ["name", "unit"]) &&
        integers(row, ["rate", "min"]) &&
        stages(row) &&
        bool(row, "available") &&
        (row.pricing === undefined || pricingRule(row.pricing)),
    ) &&
    records(
      value.payments,
      (row) =>
        strings(row, ["orderId"]) &&
        integers(row, ["amount"]) &&
        METHODS.includes(row.method) &&
        strictDate(row.day) &&
        timestamp(row.at) &&
        (row.requestId === undefined || typeof row.requestId === "string"),
    ) &&
    records(
      value.staff,
      (row) => strings(row, ["name", "email", "role"]) && bool(row, "active"),
    ) &&
    records(
      value.activity,
      (row) =>
        strings(row, ["label", "detail", "actor", "role"]) && timestamp(row.at),
    )
  );
}
