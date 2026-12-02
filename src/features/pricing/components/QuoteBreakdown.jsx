import { useMoney } from "../../../app/providers/LaundryProvider.jsx";
import {
  PRICING_MODELS,
  ROUNDING,
  weightBased,
} from "../../../domain/pricing.js";

export function QuoteBreakdown({ quote, details = false }) {
  const money = useMoney();
  const { lines, fee, discount, total } = quote;
  const serviceFees = lines.reduce((sum, line) => sum + line.surcharge, 0);
  const base = lines.reduce((sum, line) => sum + line.base, 0);
  return (
    <div className="quote-breakdown">
      <ul className="quote-lines">
        {lines.map((line) => (
          <li key={line.id}>
            <div>
              <strong>{line.serviceName}</strong>
              <b>{money(line.total)}</b>
            </div>
            <small>{describeLine(line, money)}</small>
            {details && <small>{describeRule(line, money)}</small>}
          </li>
        ))}
      </ul>
      <dl className="breakdown">
        <div>
          <dt>Service subtotal</dt>
          <dd>{money(base)}</dd>
        </div>
        {serviceFees > 0 && (
          <div>
            <dt>Additional service fees</dt>
            <dd>{money(serviceFees)}</dd>
          </div>
        )}
        <div>
          <dt>Express fee</dt>
          <dd>{money(fee)}</dd>
        </div>
        <div>
          <dt>
            Discount
            {quote.discountMode === "percent"
              ? " (" + quote.discountValue / 100 + "%)"
              : ""}
          </dt>
          <dd>−{money(discount)}</dd>
        </div>
        <div className="total">
          <dt>Total amount</dt>
          <dd>{money(total)}</dd>
        </div>
      </dl>
    </div>
  );
}

function describeLine(line, money) {
  const fees = line.surcharge
    ? " + " + money(line.surcharge) + " service fee"
    : "";
  if (line.bracketLimit)
    return (
      line.actual +
      " kg measured · up to " +
      line.bracketLimit +
      " kg bracket" +
      fees
    );
  if (weightBased(line.pricing))
    return (
      line.actual +
      " kg measured · " +
      line.billable +
      " kg billable · " +
      money(line.pricing.rate) +
      "/kg" +
      fees
    );
  if (line.pricing.model === "order" && !line.legacy)
    return "One flat charge" + fees;
  return (
    line.actual + " " + line.unit + " × " + money(line.pricing.rate) + fees
  );
}

function describeRule(line, money) {
  const rule = line.pricing;
  return [
    PRICING_MODELS[rule.model],
    rule.minimumWeight > 0 && "minimum " + rule.minimumWeight + " kg",
    rule.minimumCharge > 0 && "minimum " + money(rule.minimumCharge),
    rule.model === "kg" && ROUNDING[rule.rounding],
  ]
    .filter(Boolean)
    .join(" · ");
}
