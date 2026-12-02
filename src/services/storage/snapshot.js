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
        (row.claimedAt === null || strictDate(row.claimedAt)),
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
        bool(row, "available"),
    ) &&
    records(
      value.payments,
      (row) =>
        strings(row, ["orderId"]) &&
        integers(row, ["amount"]) &&
        METHODS.includes(row.method) &&
        strictDate(row.day) &&
        timestamp(row.at),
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
