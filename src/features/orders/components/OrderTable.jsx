import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import {
  useLaundryState,
  useMoney,
} from "../../../app/providers/LaundryProvider.jsx";
import {
  displayDate,
  lookup,
  overdue,
  paymentStatus,
} from "../../../domain/readModels.js";
import { Avatar, Badge, Table } from "../../../components/ui/index.js";

export function OrderTable({ rows, pageSize = 10 }) {
  const state = useLaundryState(),
    money = useMoney();
  return (
    <Table
      rows={rows}
      pageSize={pageSize}
      columns={[
        {
          label: "Order ID",
          render: (o) => (
            <Link className="table-link" to={"/orders/" + o.id}>
              {o.id}
            </Link>
          ),
        },
        {
          label: "Customer",
          render: (o) => {
            const n =
              lookup(state.customers, o.customerId)?.name || "Unknown customer";
            return (
              <span className="person">
                <Avatar name={n} />
                <strong>{n}</strong>
              </span>
            );
          },
        },
        { label: "Service", render: (o) => o.serviceName },
        { label: "Status", render: (o) => <Badge>{o.status}</Badge> },
        {
          label: "Pickup date",
          render: (o) => (
            <span className={overdue(o) ? "due" : ""}>
              {displayDate(o.pickup, { month: "short", day: "numeric" })}
            </span>
          ),
        },
        { label: "Total", render: (o) => <strong>{money(o.total)}</strong> },
        {
          label: "Payment",
          render: (o) => <Badge>{paymentStatus(state, o)}</Badge>,
        },
        {
          label: "Open",
          render: (o) => (
            <Link
              className="row-link"
              aria-label={"Open " + o.id}
              to={"/orders/" + o.id}
            >
              <ChevronRight size={16} />
            </Link>
          ),
        },
      ]}
    />
  );
}
