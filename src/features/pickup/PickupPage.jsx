import { useState } from "react";
import { Link } from "react-router-dom";
import { PackageCheck } from "lucide-react";
import {
  useLaundryState,
  useMoney,
} from "../../app/providers/LaundryProvider.jsx";
import {
  balance,
  displayDate,
  lookup,
  overdue,
  paymentStatus,
} from "../../domain/readModels.js";
import {
  Badge,
  Button,
  Page,
  Panel,
  Table,
} from "../../components/ui/index.js";
import { ClaimModal } from "./components/ClaimModal.jsx";
export default function Pickup() {
  const state = useLaundryState(),
    money = useMoney(),
    [filter, setFilter] = useState("Ready"),
    [m, setM] = useState(null);
  const ready = state.orders.filter((o) => o.status === "Ready for Pickup");
  const claimed = state.orders
    .filter((o) => o.status === "Claimed")
    .sort((a, b) => (b.claimedAt ?? "").localeCompare(a.claimedAt ?? ""));
  const late = ready.filter(overdue),
    rows = filter === "Claimed" ? claimed : filter === "Overdue" ? late : ready;
  return (
    <Page
      label="MANAGEMENT"
      title="Pickup management"
      subtitle="Release completed orders and keep an eye on overdue collections."
    >
      <Panel title="Collection queue">
        <div className="toolbar">
          <div className="tabs" aria-label="Pickup status">
            {[
              ["Ready", ready.length],
              ["Overdue", late.length],
              ["Claimed", claimed.length],
            ].map(([name, n]) => (
              <Button
                key={name}
                tone={filter === name ? "selected" : "ghost"}
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
              >
                {name} <span>{n}</span>
              </Button>
            ))}
          </div>
        </div>
        <Table
          rows={rows}
          columns={[
            {
              label: "Order",
              render: (o) => (
                <Link className="table-link" to={"/orders/" + o.id}>
                  {o.id}
                </Link>
              ),
            },
            {
              label: "Customer",
              render: (o) => lookup(state.customers, o.customerId)?.name,
            },
            {
              label: "Expected pickup",
              render: (o) => (
                <span className={overdue(o) ? "due" : ""}>
                  {displayDate(o.pickup)}
                </span>
              ),
            },
            {
              label: "Outstanding",
              render: (o) => <strong>{money(balance(state, o))}</strong>,
            },
            {
              label: "Payment",
              render: (o) => <Badge>{paymentStatus(state, o)}</Badge>,
            },
            {
              label: "Collection",
              render: (o) =>
                o.claimedAt ? (
                  displayDate(o.claimedAt)
                ) : (
                  <Button icon={PackageCheck} onClick={() => setM(o)}>
                    Mark as claimed
                  </Button>
                ),
            },
          ]}
        />
      </Panel>
      {m && <ClaimModal order={m} onClose={() => setM(null)} />}
    </Page>
  );
}
