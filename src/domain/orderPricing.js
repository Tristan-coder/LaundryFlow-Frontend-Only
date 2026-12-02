import { charge, lookup, STATUS } from "./readModels.js";
import {
  calculateOrderPrice,
  calculatePrice,
  legacyRule,
  pricingUnit,
  serviceRule,
} from "./pricing.js";
import { check } from "./validation.js";

export function orderLines(order) {
  if (order.lines) return order.lines;
  const base = charge({
    quantity: order.quantity,
    rate: order.rate,
    min: order.min,
  }).base;
  return [
    {
      id: "legacy",
      serviceId: order.serviceId,
      serviceName: order.serviceName,
      unit: order.unit,
      pricing: legacyRule(order),
      legacy: true,
      steps: order.steps,
      actual: order.quantity,
      billable: order.quantity,
      base,
      surcharge: 0,
      total: base,
      bracketLimit: null,
    },
  ];
}

export function priceOrderLines(items, services, previous) {
  check(
    Array.isArray(items) && items.length >= 1 && items.length <= 20,
    "Add between 1 and 20 service lines.",
  );
  const oldLines = previous ? orderLines(previous) : [];
  const ids = new Set();
  return items.map((item, index) => {
    check(
      item &&
        typeof item.id === "string" &&
        item.id.length <= 100 &&
        !ids.has(item.id),
      "Each service line needs a unique identifier.",
    );
    ids.add(item.id);
    try {
      const prior = oldLines.find(
        (line) => line.id === item.id && line.serviceId === item.serviceId,
      );
      const service = lookup(services, item.serviceId);
      check(prior || service?.available, "Select an available service.");
      const pricing = prior?.pricing ?? serviceRule(service);
      const legacy = prior?.legacy ?? !service?.pricing;
      const result =
        prior && Number(item.quantity) === prior.actual
          ? {
              actual: prior.actual,
              billable: prior.billable,
              base: prior.base,
              surcharge: prior.surcharge,
              total: prior.total,
              bracketLimit: prior.bracketLimit,
            }
          : calculatePrice(pricing, item.quantity, { legacy });
      return {
        id: item.id,
        serviceId: item.serviceId,
        serviceName: prior?.serviceName ?? service.name,
        steps: [...(prior?.steps ?? service.steps)],
        pricing: structuredClone(pricing),
        legacy,
        unit: prior?.unit ?? pricingUnit(pricing),
        ...result,
      };
    } catch (error) {
      check(false, "Line " + (index + 1) + ": " + error.message);
    }
  });
}

export function summarizeQuote(lines, fee, mode, value) {
  return {
    lines,
    ...calculateOrderPrice(lines, fee, mode, value),
    steps: STATUS.slice(1, 4).filter((stage) =>
      lines.some((line) => line.steps.includes(stage)),
    ),
  };
}

export function snapshotQuote(order) {
  return {
    lines: orderLines(order),
    total: order.total,
    fee: order.fee,
    discount: order.discount,
    discountMode: order.discountMode ?? "fixed",
    discountValue: order.discountValue ?? order.discount,
  };
}

export function structureChanged(before, after) {
  return (
    before.length !== after.length ||
    before.some(
      (line, index) =>
        line.id !== after[index].id ||
        line.serviceId !== after[index].serviceId,
    )
  );
}

export function priceChanged(previous, quote) {
  if (!previous) return false;
  const before = orderLines(previous);
  return (
    structureChanged(before, quote.lines) ||
    quote.lines.some((line, index) => line.actual !== before[index].actual) ||
    quote.fee !== previous.fee ||
    quote.discountMode !== (previous.discountMode ?? "fixed") ||
    quote.discountValue !== (previous.discountValue ?? previous.discount) ||
    quote.total !== previous.total
  );
}
