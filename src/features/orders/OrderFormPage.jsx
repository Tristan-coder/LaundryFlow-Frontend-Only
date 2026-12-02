import { useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Plus } from "lucide-react";
import {
  useLaundryState,
  useRole,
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
import { QuoteBreakdown } from "../pricing/components/QuoteBreakdown.jsx";
import { OrderLineFields } from "./components/OrderLineFields.jsx";
import { useOrderEditor } from "./hooks/useOrderEditor.js";

export default function OrderForm() {
  const { id } = useParams();
  const state = useLaundryState();
  const order = lookup(state.orders, id);
  if (id && (!order || !active(order)))
    return (
      <Page
        title="Order cannot be edited"
        subtitle="This order is closed or no longer available."
        back="/orders"
      />
    );
  return <OrderEditor key={id || "new"} order={order} />;
}

function OrderEditor({ order }) {
  const editor = useOrderEditor(order);
  const canDiscount = useRole() === "Admin";
  const {
    fields,
    fieldProps,
    setField,
    quote,
    quoteError,
    id,
    error,
    submitOrder,
    customers,
    canAdjust,
    adjustmentNeeded,
  } = editor;
  const [customerModal, setCustomerModal] = useState(false);
  return (
    <Page
      label="ORDER WORKFLOW"
      title={order ? "Edit order" : "Create new order"}
      subtitle={
        order
          ? "Keep the confirmed quote or record an authorized adjustment."
          : "Weigh each bag or count special items. LaundryFlow applies the saved rates."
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
              <Button icon={Plus} onClick={() => setCustomerModal(true)}>
                Add customer
              </Button>
            </div>
            <OrderLineFields order={order} editor={editor} />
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
            <Field label="Priority">
              <select
                aria-label="Priority"
                {...fieldProps("priority")}
                disabled={!canAdjust}
              >
                <option>Normal</option>
                <option>Express</option>
              </select>
            </Field>
            <Field label="Special instructions (optional)">
              <textarea rows="3" maxLength="500" {...fieldProps("notes")} />
            </Field>
          </div>
        </Panel>
        <Panel
          title="Price breakdown"
          subtitle={
            order
              ? "Existing service lines use their saved pricing rules."
              : "Staff enter quantities; saved rules set the prices."
          }
          className="summary"
        >
          <div className="fields padded">
            {canDiscount && (
              <div className="field-grid">
                <Field label="Discount type">
                  <select {...fieldProps("discountMode")} disabled={!canAdjust}>
                    <option value="fixed">Fixed amount (₱)</option>
                    <option value="percent">Percentage (%)</option>
                  </select>
                </Field>
                <Field
                  label={
                    fields.discountMode === "percent"
                      ? "Discount (%)"
                      : "Discount (₱)"
                  }
                >
                  <input
                    type="number"
                    min="0"
                    max={fields.discountMode === "percent" ? 100 : undefined}
                    step=".01"
                    {...fieldProps("discount")}
                    disabled={!canAdjust}
                  />
                </Field>
              </div>
            )}
            {quote ? (
              <QuoteBreakdown quote={quote} />
            ) : (
              <p className="muted">{quoteError}</p>
            )}
            {order && !canAdjust && (
              <p className="muted">
                Ask an Admin to adjust quoted prices, quantities, or services.
              </p>
            )}
            {adjustmentNeeded && canAdjust && (
              <Field
                label="Reason for adjustment"
                hint="The original quote, new quote, and reason are recorded."
              >
                <textarea
                  required
                  minLength="3"
                  maxLength="250"
                  rows="2"
                  {...fieldProps("adjustmentReason")}
                />
              </Field>
            )}
            {!order && (
              <>
                <Field label="Initial payment (optional)">
                  <input
                    type="number"
                    min="0"
                    max={quote?.total == null ? undefined : quote.total / 100}
                    step=".01"
                    placeholder="0.00"
                    {...fieldProps("initialPayment")}
                  />
                </Field>
                {Number(fields.initialPayment) > 0 && (
                  <Field label="Payment method">
                    <select {...fieldProps("method")}>
                      {METHODS.map((method) => (
                        <option key={method}>{method}</option>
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
      {customerModal && (
        <CustomerModal
          onClose={() => setCustomerModal(false)}
          onSaved={(id) => setField("customerId", id)}
        />
      )}
    </Page>
  );
}
