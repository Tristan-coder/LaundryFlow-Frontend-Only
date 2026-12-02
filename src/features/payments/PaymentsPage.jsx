import { useState } from "react";
import { Link } from "react-router-dom";
import { Receipt, Wallet } from "lucide-react";
import {
  useLaundryState,
  useMoney,
} from "../../app/providers/LaundryProvider.jsx";
import {
  balance,
  displayDate,
  lookup,
  METHODS,
  search,
  sum,
} from "../../domain/readModels.js";
import {
  Badge,
  Button,
  Empty,
  Field,
  Modal,
  Page,
  Panel,
  SearchBox,
  Table,
} from "../../components/ui/index.js";
import { PaymentModal } from "./components/PaymentModal.jsx";
import { ReceiptModal } from "./components/ReceiptModal.jsx";
export default function Payments() {
  const state = useLaundryState(),
    money = useMoney(),
    [m, setM] = useState(null),
    [q, setQ] = useState(""),
    [method, setMethod] = useState(""),
    [picked, setPicked] = useState("");
  const due = state.orders.filter(
    (o) => o.status !== "Cancelled" && balance(state, o) > 0,
  );
  const rows = state.payments.filter(
    (p) =>
      (!method || p.method === method) &&
      search(
        q,
        p.orderId,
        p.id,
        lookup(state.customers, lookup(state.orders, p.orderId)?.customerId)
          ?.name,
      ),
  );
  return (
    <Page
      label="MANAGEMENT"
      title="Payments"
      subtitle="Record simulated payments, track balances and print receipts."
      actions={
        <Button
          tone="primary"
          icon={Wallet}
          onClick={() => {
            setPicked("");
            setM({ type: "choose" });
          }}
        >
          Record payment
        </Button>
      }
    >
      <div className="mini-grid">
        <Panel>
          <div className="mini-stat">
            <span>Collected in demo</span>
            <strong>{money(sum(state.payments, (p) => p.amount))}</strong>
          </div>
        </Panel>
        <Panel>
          <div className="mini-stat">
            <span>Outstanding balance</span>
            <strong>{money(sum(due, (o) => balance(state, o)))}</strong>
          </div>
        </Panel>
        <Panel>
          <div className="mini-stat">
            <span>Orders with a balance</span>
            <strong>{due.length}</strong>
          </div>
        </Panel>
      </div>
      <Panel
        title="Payment history"
        subtitle="Cash, GCash and bank transfer are manually recorded, not processed."
      >
        <div className="toolbar">
          <SearchBox
            value={q}
            onChange={setQ}
            placeholder="Search receipts, orders or customers"
          />
          <select
            aria-label="Payment method filter"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="">All payment methods</option>
            {METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        <Table
          rows={rows}
          columns={[
            {
              label: "Order",
              render: (p) => (
                <Link className="table-link" to={"/orders/" + p.orderId}>
                  {p.orderId}
                </Link>
              ),
            },
            {
              label: "Customer",
              render: (p) =>
                lookup(
                  state.customers,
                  lookup(state.orders, p.orderId)?.customerId,
                )?.name,
            },
            { label: "Date", render: (p) => displayDate(p.day) },
            {
              label: "Method",
              render: (p) => (
                <Badge tone={p.method === "GCash" ? "blue" : "slate"}>
                  {p.method}
                </Badge>
              ),
            },
            {
              label: "Amount",
              render: (p) => <strong>{money(p.amount)}</strong>,
            },
            {
              label: "Receipt",
              render: (p) => (
                <Button
                  icon={Receipt}
                  tone="ghost"
                  onClick={() => setM({ type: "receipt", payment: p })}
                >
                  View
                </Button>
              ),
            },
          ]}
        />
      </Panel>
      {m?.type === "choose" && (
        <Modal title="Choose an order" onClose={() => setM(null)}>
          {due.length ? (
            <>
              <Field label="Outstanding orders">
                <select
                  value={picked}
                  onChange={(e) => setPicked(e.target.value)}
                >
                  <option value="">Select an order</option>
                  {due.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.id} · {lookup(state.customers, o.customerId)?.name} ·{" "}
                      {money(balance(state, o))}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="form-actions">
                <Button
                  tone="primary"
                  disabled={!picked}
                  onClick={() => setM({ type: "pay" })}
                >
                  Continue
                </Button>
              </div>
            </>
          ) : (
            <Empty
              title="All balances are settled"
              detail="Orders with an outstanding balance appear here."
            />
          )}
        </Modal>
      )}
      {m?.type === "pay" && (
        <PaymentModal
          key={picked}
          order={lookup(state.orders, picked)}
          onClose={() => setM(null)}
        />
      )}
      {m?.type === "receipt" && (
        <ReceiptModal payment={m.payment} onClose={() => setM(null)} />
      )}
    </Page>
  );
}
