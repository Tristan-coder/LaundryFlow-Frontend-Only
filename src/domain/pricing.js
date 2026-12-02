import { charge, cents } from "./readModels.js";
import { boundedMoney, check, moneyInput } from "./validation.js";

export const PRICING_MODELS = {
  kg: "Per kilogram",
  bracket: "Weight brackets",
  item: "Per item",
  load: "Per load",
  order: "Flat fee per service line",
};
export const ROUNDING = {
  exact: "Exact weight",
  half: "Round up to 0.5 kg",
  whole: "Round up to 1 kg",
};
export const weightBased = (rule) =>
  rule.model === "kg" || rule.model === "bracket";
export const pricingUnit = (rule) => (weightBased(rule) ? "kg" : rule.model);
export const legacyRule = (record) => ({
  model: record.unit,
  rate: record.rate,
  minimumWeight: 0,
  minimumCharge: record.min,
  rounding: "exact",
  surcharge: 0,
  brackets: [],
});
export const serviceRule = (record) => record.pricing ?? legacyRule(record);
const hundredths = (value) => Math.round(Number(value) * 100);
const onScale = (value) => Math.abs(value * 100 - hundredths(value)) < 1e-7;

export function validateRule(rule) {
  check(
    rule &&
      Object.hasOwn(PRICING_MODELS, rule.model) &&
      Object.hasOwn(ROUNDING, rule.rounding),
    "Choose a valid pricing model and rounding rule.",
  );
  check(
    [rule.rate, rule.minimumCharge, rule.surcharge].every(boundedMoney),
    "Enter valid nonnegative prices.",
  );
  check(
    Number.isFinite(rule.minimumWeight) &&
      rule.minimumWeight >= 0 &&
      rule.minimumWeight <= 10000 &&
      onScale(rule.minimumWeight),
    "Enter a valid minimum weight with at most two decimal places.",
  );
  check(Array.isArray(rule.brackets), "Enter valid brackets.");
  if (rule.model === "bracket") {
    check(
      !rule.rate &&
        !rule.minimumWeight &&
        !rule.minimumCharge &&
        rule.rounding === "exact",
      "Weight brackets cannot be combined with another minimum or rounding rule.",
    );
    check(
      rule.brackets.length > 0 && rule.brackets.length <= 20,
      "Enter between 1 and 20 weight brackets.",
    );
    let previousLimit = 0;
    for (const bracket of rule.brackets) {
      check(
        bracket &&
          Number.isFinite(bracket.limit) &&
          bracket.limit > previousLimit &&
          bracket.limit <= 10000 &&
          onScale(bracket.limit) &&
          boundedMoney(bracket.price),
        "Bracket limits must increase, with a valid price for each.",
      );
      previousLimit = bracket.limit;
    }
  } else {
    check(
      rule.brackets.length === 0,
      "Brackets require the weight bracket model.",
    );
    if (rule.model !== "kg")
      check(
        !rule.minimumWeight && rule.rounding === "exact",
        "Minimum weight and rounding apply to per-kilogram pricing only.",
      );
    else
      check(
        !(rule.minimumWeight && rule.minimumCharge),
        "Choose a minimum weight or a minimum charge, not both.",
      );
  }
  return rule;
}

export function ruleFromForm(form) {
  const model = form.model;
  check(
    model !== "bracket" || Array.isArray(form.brackets),
    "Enter valid brackets.",
  );
  const money = (raw, message) => {
    check(moneyInput(raw) && onScale(Number(raw)), message);
    return cents(raw);
  };
  return validateRule({
    model,
    rate: model === "bracket" ? 0 : money(form.rate, "Enter a valid rate."),
    minimumWeight:
      model === "kg" && form.minimumType === "weight"
        ? Number(form.minimumWeight)
        : 0,
    minimumCharge:
      model !== "bracket" && form.minimumType === "charge"
        ? money(form.minimumCharge, "Enter a valid minimum charge.")
        : 0,
    rounding: model === "kg" ? form.rounding : "exact",
    surcharge: money(form.surcharge, "Enter a valid additional fee."),
    brackets:
      model === "bracket"
        ? form.brackets.map(({ limit, price }) => ({
            limit: Number(limit),
            price: money(price, "Enter a valid price for each bracket."),
          }))
        : [],
  });
}

// Quantize measured weight as hundredths of a kilogram; prices are integer centavos.
export function calculatePrice(rule, quantity, { legacy = false } = {}) {
  if (!legacy) validateRule(rule);
  const actual = Number(quantity);
  const weighed = weightBased(rule);
  check(
    typeof quantity !== "boolean" &&
      Number.isFinite(actual) &&
      actual > 0 &&
      actual <= 10000 &&
      (weighed ? onScale(actual) : Number.isInteger(actual)) &&
      (legacy || rule.model !== "order" || actual === 1),
    "Enter a valid positive quantity for the selected unit.",
  );
  let billable = actual;
  let base;
  let bracketLimit = null;
  if (rule.model === "bracket") {
    const bracket = rule.brackets.find(
      ({ limit }) => hundredths(actual) <= hundredths(limit),
    );
    check(
      bracket,
      "This weight exceeds the largest bracket. Split the laundry or select another service.",
    );
    base = bracket.price;
    bracketLimit = bracket.limit;
  } else if (legacy) {
    base = charge({
      quantity: actual,
      rate: rule.rate,
      min: rule.minimumCharge,
    }).base;
  } else {
    if (weighed) {
      const increment = { exact: 1, half: 50, whole: 100 }[rule.rounding];
      billable =
        (Math.ceil(
          Math.max(hundredths(actual), hundredths(rule.minimumWeight)) /
            increment,
        ) *
          increment) /
        100;
    }
    base = Math.max(
      Math.round((hundredths(billable) * rule.rate) / 100),
      rule.minimumCharge,
    );
  }
  return {
    actual,
    billable,
    base,
    surcharge: rule.surcharge,
    total: base + rule.surcharge,
    bracketLimit,
  };
}

export function calculateOrderPrice(lines, fee, mode, value) {
  check(
    mode === "fixed" || mode === "percent",
    "Choose a valid discount type.",
  );
  check(
    moneyInput(value) && onScale(Number(value)),
    "Enter a valid discount with at most two decimal places.",
  );
  const base = lines.reduce((sum, line) => sum + line.base, 0);
  const serviceFees = lines.reduce((sum, line) => sum + line.surcharge, 0);
  const gross = base + serviceFees + fee;
  const units = cents(value);
  check(
    mode !== "percent" || units <= 10000,
    "Percentage discounts must be between 0 and 100.",
  );
  const discount =
    mode === "percent"
      ? Number((BigInt(gross) * BigInt(units) + 5000n) / 10000n)
      : units;
  check(
    boundedMoney(discount) && discount <= gross,
    "Discount cannot exceed the charge.",
  );
  return {
    base,
    serviceFees,
    fee,
    discount,
    discountMode: mode,
    discountValue: units,
    total: gross - discount,
  };
}
