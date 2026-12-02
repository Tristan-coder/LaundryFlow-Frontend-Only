import { useOrderEditor } from "./hooks/useOrderEditor.js";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Plus } from "lucide-react";
import {
  useLaundryState,
  useMoney,
} from "../../app/providers/LaundryProvider.jsx";
import { active, lookup, METHODS } from "../../domain/readModels.js";
import {
  Button,
  ErrorText,
  Field,
  Page,
  Panel,
} from "../../components/ui/index.js";

import { CustomerModal } from "../customers/components/CustomerModal.jsx";

export default function OrderForm() {
  const { id } = useParams(),
    state = useLaundryState(),
    o = lookup(state.orders, id);
  if (id && (!o || !active(o)))
    return (
      <Page
        title="Order cannot be edited"
        subtitle="This order is closed or no longer available."
        back="/orders"
      />
    );
  return <OrderEditor key={id || "new"} order={o} />;
}
function OrderEditor({ order }) {
  const money = useMoney();
  const {
    fields,
    fieldProps,
    setField,
    price,
    priceSource,
    id,
    error,
    submitOrder,
    customers,
    services,
  } = useOrderEditor(order);
  const [customer, setCustomer] = useState(false);
  return (
    <Page
      label="ORDER WORKFLOW"
      title={order ? "Edit order" : "Create new order"}
      subtitle={
        order
          ? "Update details without losing payment or status history."
          : "Register a drop-off and calculate the service charge instantly."
      }
      back={order ? "/orders/" + order.id : "/orders"}
    >
      <form onSubmit={submitOrder} className="form-grid">
        <Panel title="Order details" subtitle={id}>
          <div className="fields padded">
            <div className="customer-field">
              <Field label="Customer">
                <select required {...fieldProps("customerId")}>
                  <option value="">Select a customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                      {customer.archived ? " (archived)" : ""}
                    </option>
                  ))}
                </select>
              </Field>
              <Button icon={Plus} onClick={() => setCustomer(true)}>
                Add customer
              </Button>
            </div>
            <Field
              label="Service"
              hint={
                order && order.status !== "Received"
                  ? "Service is locked after processing begins."
                  : undefined
              }
            >
              <select
                required
                {...fieldProps("serviceId")}
                disabled={order && order.status !== "Received"}
              >
                <option value="">Select a service</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ·{" "}
                    {money(
                      service.id === order?.serviceId
                        ? order.rate
                        : service.rate,
                    )}
                    /{service.unit}
                  </option>
                ))}
              </select>
            </Field>
            <div className="field-grid">
              <Field
                label={
                  priceSource?.unit === "kg"
                    ? "Weight (kg)"
                    : "Quantity (" + (priceSource?.unit || "units") + ")"
                }
              >
                <input
                  required
                  type="number"
                  min={priceSource?.unit === "kg" ? ".01" : "1"}
                  max="10000"
                  step={priceSource?.unit === "kg" ? ".01" : "1"}
                  placeholder="0"
                  {...fieldProps("quantity")}
                />
              </Field>
              <Field label="Priority">
                <select {...fieldProps("priority")}>
                  <option>Normal</option>
                  <option>Express</option>
                </select>
              </Field>
            </div>
            <div className="field-grid">
              <Field label="Received date">
                <input required type="date" {...fieldProps("received")} />
              </Field>
              <Field label="Expected pickup">
                <input
                  required
                  type="date"
                  min={fields.received}
                  {...fieldProps("pickup")}
                />
              </Field>
            </div>
            <Field label="Special instructions (optional)">
              <textarea
                rows="3"
                placeholder="e.g. Wash whites separately"
                maxLength="500"
                {...fieldProps("notes")}
              />
            </Field>
          </div>
        </Panel>
        <Panel
          title="Price breakdown"
          subtitle="Calculated from the selected service."
          className="summary"
        >
          <div className="fields padded">
            <Field label="Discount (₱)">
              <input
                type="number"
                min="0"
                max={(price.base + price.fee) / 100}
                step=".01"
                {...fieldProps("discount")}
              />
            </Field>
            <dl className="breakdown">
              <div>
                <dt>Service subtotal</dt>
                <dd>{money(price.base)}</dd>
              </div>
              <div>
                <dt>Express fee</dt>
                <dd>{money(price.fee)}</dd>
              </div>
              <div>
                <dt>Discount</dt>
                <dd>−{money(price.discount)}</dd>
              </div>
              <div className="total">
                <dt>Total amount</dt>
                <dd>{money(price.total)}</dd>
              </div>
            </dl>
            {!order && (
              <>
                <Field label="Initial payment (optional)">
                  <input
                    type="number"
                    min="0"
                    max={price.total / 100}
                    step=".01"
                    placeholder="0.00"
                    {...fieldProps("initialPayment")}
                  />
                </Field>
                {Number(fields.initialPayment) > 0 && (
                  <Field label="Payment method">
                    <select {...fieldProps("method")}>
                      {METHODS.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </Field>
                )}
              </>
            )}
            <ErrorText>{error}</ErrorText>
            <Button type="submit" tone="primary" icon={order ? Check : Plus}>
              {order ? "Save changes" : "Create order"}
            </Button>
          </div>
        </Panel>
      </form>
      {customer && (
        <CustomerModal
          onClose={() => setCustomer(false)}
          onSaved={(id) => setField("customerId", id)}
        />
      )}
    </Page>
  );
}
