import { pricingUnit, ruleFromForm } from "./pricing.js";
import { cents, lookup, STATUS } from "./readModels.js";
import {
  boundedMoney,
  check,
  clockTime,
  moneyInput,
  newId,
} from "./validation.js";

export function saveService({ state: s, data, log }) {
  const svc = lookup(s.services, data.id);
  check(!data.id || svc, "Service not found.");
  const pricing = data.pricing ? ruleFromForm(data.pricing) : null;
  const rate = pricing?.rate ?? cents(data.rate),
    min = pricing?.minimumCharge ?? cents(data.min);
  check(
    data.name?.trim().length >= 2 &&
      (pricing || (moneyInput(data.rate) && moneyInput(data.min))) &&
      boundedMoney(rate) &&
      boundedMoney(min),
    "Enter a name and valid prices.",
  );
  const unit = pricing ? pricingUnit(pricing) : data.unit;
  check(
    ["kg", "item", "load", "order"].includes(unit),
    "Select a pricing unit.",
  );
  const steps = STATUS.slice(1, 4).filter((st) => data.steps?.includes(st));
  const row = {
    id: svc?.id ?? newId("service"),
    name: data.name.trim(),
    rate,
    min,
    unit,
    ...(pricing ? { pricing } : {}),
    available: !!data.available,
    steps,
  };
  if (svc) {
    if (!pricing) delete svc.pricing;
    Object.assign(svc, row);
  } else s.services.push(row);
  log("Service settings updated", row.name);
}

export function saveStaff({ state: s, data, log }) {
  const old = lookup(s.staff, data.id);
  check(!data.id || old, "Staff profile not found.");
  check(
    data.name?.trim().length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || ""),
    "Enter a name and valid email.",
  );
  check(["Admin", "Staff"].includes(data.role), "Choose a valid role.");
  const row = {
    id: old?.id ?? newId("staff"),
    name: data.name.trim(),
    email: data.email.trim(),
    role: data.role,
    active: !!data.active,
  };
  check(
    !s.staff.some(
      (a) =>
        a.id !== row.id && a.email.toLowerCase() === row.email.toLowerCase(),
    ),
    "That email is already in use.",
  );
  if (old) Object.assign(old, row);
  else s.staff.push(row);
  log("Staff profile saved", row.name);
}

export function saveSettings({ state: s, data, log }) {
  const express = cents(data.express);
  check(data.business?.trim().length >= 2, "Enter the business name.");
  check(
    moneyInput(data.express) && boundedMoney(express),
    "Enter a valid express fee.",
  );
  check(
    clockTime(data.opens) && clockTime(data.closes) && data.opens < data.closes,
    "Closing time must follow opening time.",
  );
  check(
    !data.defaultService ||
      !!lookup(s.services, data.defaultService)?.available,
    "Select an active default service.",
  );
  check(
    ["symbol", "code"].includes(data.currencyDisplay),
    "Choose a currency format.",
  );
  s.settings = {
    business: data.business.trim(),
    contact: data.contact?.trim() || "",
    address: data.address?.trim() || "",
    express,
    opens: data.opens,
    closes: data.closes,
    defaultService: data.defaultService,
    currencyDisplay: data.currencyDisplay,
  };
  log("Business settings updated", s.settings.business);
}
