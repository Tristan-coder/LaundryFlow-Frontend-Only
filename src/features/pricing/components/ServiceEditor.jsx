import { useState } from "react";
import { ActionForm } from "../../../components/shared/ActionForm.jsx";
import { Button, Field, Modal } from "../../../components/ui/index.js";
import { useMoney } from "../../../app/providers/LaundryProvider.jsx";
import { STATUS } from "../../../domain/readModels.js";
import {
  PRICING_MODELS,
  ROUNDING,
  calculatePrice,
  ruleFromForm,
  serviceRule,
} from "../../../domain/pricing.js";
import { newId } from "../../../domain/validation.js";

function formFor(service) {
  const rule = service ? serviceRule(service) : null;
  return {
    model: rule?.model ?? "kg",
    rate: (rule?.rate ?? 0) / 100,
    minimumType: rule?.minimumWeight
      ? "weight"
      : rule?.minimumCharge
        ? "charge"
        : "none",
    minimumWeight: rule?.minimumWeight ?? 0,
    minimumCharge: (rule?.minimumCharge ?? 0) / 100,
    rounding: rule?.rounding ?? "exact",
    surcharge: (rule?.surcharge ?? 0) / 100,
    brackets: rule?.brackets.length
      ? rule.brackets.map(({ limit, price }, i) => ({
          id: String(i),
          limit,
          price: price / 100,
        }))
      : [{ id: "starter", limit: 3, price: 210 }],
  };
}

export function ServiceEditor({ service, expressFee, onClose }) {
  const [pricing, setPricing] = useState(() => formFor(service));
  const field = (key) => ({
    value: pricing[key],
    onChange: (event) =>
      setPricing((previous) => ({ ...previous, [key]: event.target.value })),
  });
  function updateBracket(id, key, value) {
    setPricing((previous) => ({
      ...previous,
      brackets: previous.brackets.map((bracket) =>
        bracket.id === id ? { ...bracket, [key]: value } : bracket,
      ),
    }));
  }
  return (
    <Modal title={service ? "Edit service" : "New service"} onClose={onClose}>
      <p className="muted">
        Saved rates apply to new service lines only. Existing orders keep their
        quoted rates.
      </p>
      <ActionForm
        type="saveService"
        id={service?.id}
        success="Service saved"
        onClose={onClose}
        readForm={(form) => ({
          ...Object.fromEntries(form),
          steps: form.getAll("steps"),
          pricing,
        })}
      >
        <Field label="Service name">
          <input
            required
            name="name"
            maxLength="75"
            defaultValue={service?.name}
          />
        </Field>
        <div className="field-grid">
          <Field label="Pricing model">
            <select {...field("model")}>
              {Object.entries(PRICING_MODELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          {pricing.model !== "bracket" && (
            <Field label="Rate (₱)">
              <input
                required
                type="number"
                min="0"
                step=".01"
                {...field("rate")}
              />
            </Field>
          )}
        </div>
        {pricing.model === "kg" && (
          <>
            <div className="field-grid">
              <Field label="Minimum rule">
                <select {...field("minimumType")}>
                  <option value="none">No minimum</option>
                  <option value="weight">Minimum billable weight</option>
                  <option value="charge">Minimum charge</option>
                </select>
              </Field>
              <Field label="Weight rounding">
                <select {...field("rounding")}>
                  {Object.entries(ROUNDING).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {pricing.minimumType === "weight" && (
              <Field label="Minimum weight (kg)">
                <input
                  required
                  type="number"
                  min=".01"
                  step=".01"
                  {...field("minimumWeight")}
                />
              </Field>
            )}
            {pricing.minimumType === "charge" && (
              <Field label="Minimum charge (₱)">
                <input
                  required
                  type="number"
                  min=".01"
                  step=".01"
                  {...field("minimumCharge")}
                />
              </Field>
            )}
          </>
        )}
        {pricing.model !== "kg" && pricing.model !== "bracket" && (
          <div className="field-grid">
            <Field label="Minimum rule">
              <select {...field("minimumType")}>
                <option value="none">No minimum</option>
                {pricing.minimumType === "weight" && (
                  <option value="weight" disabled>
                    Weight minimum does not apply
                  </option>
                )}
                <option value="charge">Minimum charge</option>
              </select>
            </Field>
            {pricing.minimumType === "charge" && (
              <Field label="Minimum charge (₱)">
                <input
                  required
                  type="number"
                  min=".01"
                  step=".01"
                  {...field("minimumCharge")}
                />
              </Field>
            )}
          </div>
        )}
        {pricing.model === "bracket" && (
          <fieldset className="pricing-brackets">
            <legend>Weight brackets</legend>
            <p className="muted">
              Limits are inclusive. Enter each next limit in ascending order.
            </p>
            {pricing.brackets.map((bracket, index) => (
              <div className="field-grid" key={bracket.id}>
                <Field label={"Bracket " + (index + 1) + " up to (kg)"}>
                  <input
                    required
                    type="number"
                    min=".01"
                    step=".01"
                    value={bracket.limit}
                    onChange={(e) =>
                      updateBracket(bracket.id, "limit", e.target.value)
                    }
                  />
                </Field>
                <Field label={"Bracket " + (index + 1) + " price (₱)"}>
                  <input
                    required
                    type="number"
                    min="0"
                    step=".01"
                    value={bracket.price}
                    onChange={(e) =>
                      updateBracket(bracket.id, "price", e.target.value)
                    }
                  />
                </Field>
                {pricing.brackets.length > 1 && (
                  <Button
                    onClick={() =>
                      setPricing((current) => ({
                        ...current,
                        brackets: current.brackets.filter(
                          ({ id }) => id !== bracket.id,
                        ),
                      }))
                    }
                  >
                    Remove bracket {index + 1}
                  </Button>
                )}
              </div>
            ))}
            <Button
              disabled={pricing.brackets.length >= 20}
              onClick={() =>
                setPricing((current) => ({
                  ...current,
                  brackets: [
                    ...current.brackets,
                    { id: newId("bracket"), limit: "", price: "" },
                  ],
                }))
              }
            >
              Add weight bracket
            </Button>
          </fieldset>
        )}
        <Field
          label="Additional service fee (₱)"
          hint="Added once per service line, separate from express."
        >
          <input
            required
            type="number"
            min="0"
            step=".01"
            {...field("surcharge")}
          />
        </Field>
        <PricingPreview pricing={pricing} expressFee={expressFee} />
        <fieldset>
          <legend>Processing stages</legend>
          {STATUS.slice(1, 4).map((step) => (
            <label className="check" key={step}>
              <input
                type="checkbox"
                name="steps"
                value={step}
                defaultChecked={!service || service.steps.includes(step)}
              />
              {step}
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input
            type="checkbox"
            name="available"
            defaultChecked={service?.available ?? true}
          />{" "}
          Available for new orders
        </label>
      </ActionForm>
    </Modal>
  );
}

function PricingPreview({ pricing, expressFee }) {
  const money = useMoney();
  const [quantity, setQuantity] = useState("1.8");
  const [express, setExpress] = useState(false);
  const weight = pricing.model === "kg" || pricing.model === "bracket";
  let result;
  let error;
  try {
    result = calculatePrice(
      ruleFromForm(pricing),
      pricing.model === "order" ? 1 : quantity,
    );
  } catch (failure) {
    error = failure.message;
  }
  return (
    <fieldset className="pricing-preview">
      <legend>Live price preview</legend>
      <div className="field-grid">
        {pricing.model !== "order" && (
          <Field label={weight ? "Preview weight (kg)" : "Preview quantity"}>
            <input
              type="number"
              step="any"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </Field>
        )}
        <label className="check">
          <input
            type="checkbox"
            checked={express}
            onChange={(event) => setExpress(event.target.checked)}
          />
          Preview as express
        </label>
      </div>
      {result ? (
        <dl className="breakdown">
          {weight && (
            <div>
              <dt>Actual weight</dt>
              <dd>{result.actual} kg</dd>
            </div>
          )}
          {weight && (
            <div>
              <dt>
                {result.bracketLimit ? "Bracket limit" : "Billable weight"}
              </dt>
              <dd>{result.bracketLimit ?? result.billable} kg</dd>
            </div>
          )}
          <div>
            <dt>Laundry charge</dt>
            <dd>{money(result.base)}</dd>
          </div>
          <div>
            <dt>Service fee</dt>
            <dd>{money(result.surcharge)}</dd>
          </div>
          <div>
            <dt>Express fee</dt>
            <dd>{money(express ? expressFee : 0)}</dd>
          </div>
          <div className="total">
            <dt>Preview total</dt>
            <dd>{money(result.total + (express ? expressFee : 0))}</dd>
          </div>
        </dl>
      ) : (
        <p className="muted">{error}</p>
      )}
    </fieldset>
  );
}
