import { QuoteBreakdown } from "../pricing/components/QuoteBreakdown.jsx";
import { snapshotQuote } from "../../domain/orderPricing.js";
import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  PackageCheck,
  Pencil,
  Receipt,
  Wallet,
} from "lucide-react";
import {
  useDispatch,
  useLaundryState,
  useMoney,
} from "../../app/providers/LaundryProvider.jsx";
import {
  active,
  balance,
  displayDate,
  lookup,
  nextStage,
  overdue,
  paid,
  paymentStatus,
  stages,
} from "../../domain/readModels.js";
import {
  ActionLink,
  Badge,
  Button,
  Confirm,
  ErrorText,
  Page,
  Panel,
} from "../../components/ui/index.js";

import { PaymentModal } from "../payments/components/PaymentModal.jsx";
import { ReceiptModal } from "../payments/components/ReceiptModal.jsx";
import { ClaimModal } from "../pickup/components/ClaimModal.jsx";
export default function OrderDetails() {
  const { id } = useParams(),
    state = useLaundryState(),
    dispatch = useDispatch(),
    money = useMoney(),
    [modal, setModal] = useState(null),
    [error, setError] = useState("");
  const o = lookup(state.orders, id);
  if (!o)
    return (
      <Page
        title="Order not found"
        subtitle="It may have been removed by a demo reset."
        back="/orders"
      />
    );
  const c = lookup(state.customers, o.customerId),
    next = nextStage(o),
    bal = balance(state, o),
    seq = stages(o),
    idx = seq.indexOf(o.status);
  const payments = state.payments.filter((p) => p.orderId === id);
  return (
    <Page
      label="ORDER DETAILS"
      title={o.id}
      subtitle={(c?.name || "Unknown customer") + " · " + o.serviceName}
      back="/orders"
      actions={
        <>
          {active(o) && (
            <ActionLink icon={Pencil} to={"/orders/" + id + "/edit"}>
              Edit order
            </ActionLink>
          )}
          {bal > 0 && o.status !== "Cancelled" && (
            <Button
              icon={Wallet}
              tone="primary"
              onClick={() => setModal("pay")}
            >
              Record payment
            </Button>
          )}
        </>
      }
    >
      <ErrorText>{error}</ErrorText>
      <div className="form-grid">
        <div className="stack">
          <Panel title="Processing status" action={<Badge>{o.status}</Badge>}>
            <div className="padded">
              {o.status === "Cancelled" ? (
                <p className="muted">
                  This order was cancelled and cannot progress.
                </p>
              ) : (
                <ol className="steps">
                  {seq.map((step, i) => (
                    <li key={step} className={i <= idx ? "done" : ""}>
                      <span>{i < idx ? <Check size={14} /> : i + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              )}
              <div className="actions">
                {next && next !== "Claimed" && (
                  <Button
                    tone="primary"
                    icon={ArrowRight}
                    onClick={() => {
                      try {
                        dispatch(
                          "advance",
                          { id, expectedStatus: o.status },
                          "Moved to " + next,
                        );
                      } catch (e) {
                        setError(e.message);
                      }
                    }}
                  >
                    Move to {next}
                  </Button>
                )}
                {o.status === "Ready for Pickup" && (
                  <Button
                    tone="primary"
                    icon={PackageCheck}
                    onClick={() => setModal("claim")}
                  >
                    Mark as claimed
                  </Button>
                )}
                {active(o) && (
                  <Button tone="ghost" onClick={() => setModal("cancel")}>
                    Cancel order
                  </Button>
                )}
              </div>
            </div>
          </Panel>
          <Panel title="Drop-off information">
            <dl className="details padded">
              <div>
                <dt>Customer</dt>
                <dd>{c?.name}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{c?.phone}</dd>
              </div>
              <div>
                <dt>Service</dt>
                <dd>{o.serviceName}</dd>
              </div>
              <div>
                <dt>{o.lines?.length > 1 ? "Service lines" : "Quantity"}</dt>
                <dd>
                  {o.lines?.length > 1
                    ? o.lines.length
                    : o.quantity + " " + o.unit}
                </dd>
              </div>
              <div>
                <dt>Received</dt>
                <dd>{displayDate(o.received)}</dd>
              </div>
              <div>
                <dt>Expected pickup</dt>
                <dd className={overdue(o) ? "due" : ""}>
                  {displayDate(o.pickup)}
                </dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>{o.priority}</dd>
              </div>
              {o.claimedAt && (
                <div>
                  <dt>Actual pickup</dt>
                  <dd>{displayDate(o.claimedAt)}</dd>
                </div>
              )}
              <div className="span">
                <dt>Special instructions</dt>
                <dd>{o.notes || "None"}</dd>
              </div>
            </dl>
          </Panel>
        </div>
        <div className="stack">
          <Panel
            title="Payment summary"
            action={<Badge>{paymentStatus(state, o)}</Badge>}
          >
            <div className="padded">
              <dl className="breakdown">
                <div>
                  <dt>Order total</dt>
                  <dd>{money(o.total)}</dd>
                </div>
                <div>
                  <dt>Amount paid</dt>
                  <dd>{money(paid(state, id))}</dd>
                </div>
                <div className="total">
                  <dt>Outstanding</dt>
                  <dd>{money(bal)}</dd>
                </div>
              </dl>
            </div>
          </Panel>
          <Panel title="Confirmed price breakdown">
            <div className="padded">
              <QuoteBreakdown quote={snapshotQuote(o)} details />
            </div>
          </Panel>
          {o.adjustments?.length > 0 && (
            <Panel title="Quote history">
              <ul className="quote-history padded">
                {o.adjustments.map((adjustment, index) => (
                  <li key={adjustment.at + index}>
                    <strong>
                      {money(adjustment.before.total)} →{" "}
                      {money(adjustment.after.total)}
                    </strong>
                    <small>{adjustment.reason}</small>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Receipts" subtitle="Recorded demo payments">
            <div className="padded receipts">
              {payments.length ? (
                payments.map((p) => (
                  <Button key={p.id} icon={Receipt} onClick={() => setModal(p)}>
                    {p.method} · {money(p.amount)}
                  </Button>
                ))
              ) : (
                <p className="muted">No payments recorded yet.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>
      {modal === "pay" && (
        <PaymentModal order={o} onClose={() => setModal(null)} />
      )}
      {modal === "claim" && (
        <ClaimModal order={o} onClose={() => setModal(null)} />
      )}
      {modal === "cancel" && (
        <Confirm
          title={"Cancel " + id + "?"}
          description="The order will stop processing. Recorded payments stay in the history. No refund is processed in this demo."
          label="Cancel order"
          onClose={() => setModal(null)}
          onConfirm={() =>
            dispatch("cancel", { id, confirmed: true }, "Order cancelled")
          }
        />
      )}
      {modal && typeof modal === "object" && (
        <ReceiptModal payment={modal} onClose={() => setModal(null)} />
      )}
    </Page>
  );
}
