import { Plus, Trash2 } from "lucide-react";
import { Button, Field } from "../../../components/ui/index.js";
import { useMoney } from "../../../app/providers/LaundryProvider.jsx";
import { lookup } from "../../../domain/readModels.js";
import { orderLines } from "../../../domain/orderPricing.js";
import { serviceRule, weightBased } from "../../../domain/pricing.js";

export function OrderLineFields({ editor, order }) {
  const money = useMoney();
  const saved = order ? orderLines(order) : [];
  const {
    fields,
    services,
    changeLine,
    removeLine,
    addLine,
    canAdjust,
    canChangeServices,
  } = editor;
  return (
    <section className="order-line-editor" aria-label="Service lines">
      {fields.lines.map((line, index) => {
        const snapshot = saved.find(
          (item) => item.id === line.id && item.serviceId === line.serviceId,
        );
        const service = lookup(services, line.serviceId);
        const rule = snapshot?.pricing ?? (service && serviceRule(service));
        const weighed = rule && weightBased(rule);
        const flat =
          rule?.model === "order" && !(snapshot?.legacy ?? !service?.pricing);
        return (
          <fieldset className="order-line" key={line.id}>
            <legend>Service line {index + 1}</legend>
            <div className="field-grid">
              <Field label={index === 0 ? "Service" : "Service " + (index + 1)}>
                <select
                  required
                  value={line.serviceId}
                  disabled={!canChangeServices}
                  onChange={(event) =>
                    changeLine(line.id, "serviceId", event.target.value)
                  }
                >
                  <option value="">Select a service</option>
                  {services
                    .filter(
                      (option) =>
                        option.available || option.id === snapshot?.serviceId,
                    )
                    .map((option) => {
                      const pricing =
                        option.id === snapshot?.serviceId
                          ? snapshot.pricing
                          : serviceRule(option);
                      return (
                        <option key={option.id} value={option.id}>
                          {option.id === snapshot?.serviceId
                            ? snapshot.serviceName
                            : option.name}{" "}
                          ·{" "}
                          {pricing.model === "bracket"
                            ? "Weight brackets"
                            : money(pricing.rate) +
                              "/" +
                              (snapshot?.serviceId === option.id
                                ? snapshot.unit
                                : option.unit)}
                        </option>
                      );
                    })}
                  {snapshot && !service && (
                    <option value={snapshot.serviceId}>
                      {snapshot.serviceName} (saved quote)
                    </option>
                  )}
                </select>
              </Field>
              {flat ? (
                <p className="muted">One flat charge for this line.</p>
              ) : (
                <Field
                  label={
                    (weighed
                      ? "Weight (kg)"
                      : "Quantity (" +
                        (snapshot?.unit ?? service?.unit ?? "units") +
                        ")") + (index ? " · line " + (index + 1) : "")
                  }
                >
                  <input
                    required
                    type="number"
                    min={weighed ? ".01" : "1"}
                    max="10000"
                    step={weighed ? ".01" : "1"}
                    disabled={!canAdjust}
                    value={line.quantity}
                    onChange={(event) =>
                      changeLine(line.id, "quantity", event.target.value)
                    }
                  />
                </Field>
              )}
            </div>
            {canChangeServices && fields.lines.length > 1 && (
              <Button
                icon={Trash2}
                tone="ghost"
                onClick={() => removeLine(line.id)}
              >
                Remove line {index + 1}
              </Button>
            )}
          </fieldset>
        );
      })}
      {canChangeServices && (
        <Button
          icon={Plus}
          disabled={fields.lines.length >= 20}
          onClick={addLine}
        >
          Add service line
        </Button>
      )}
    </section>
  );
}
