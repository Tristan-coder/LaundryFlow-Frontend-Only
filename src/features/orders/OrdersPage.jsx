import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { useLaundryState } from "../../app/providers/LaundryProvider.jsx";
import { STATUS } from "../../domain/readModels.js";
import {
  ActionLink,
  Page,
  Panel,
  SearchBox,
} from "../../components/ui/index.js";

import { OrderTable } from "./components/OrderTable.jsx";
import { selectOrders } from "../../domain/orders.js";

export default function Orders() {
  const state = useLaundryState(),
    [params, setParams] = useSearchParams();
  const q = params.get("q") || "",
    filter = params.get("status") || "",
    order = params.get("sort") || "new";
  const change = (k, v) =>
    setParams(
      (old) => {
        const p = new URLSearchParams(old);
        v ? p.set(k, v) : p.delete(k);
        return p;
      },
      { replace: true },
    );
  const rows = selectOrders(state.orders, state.customers, {
    query: q,
    status: filter,
    sort: order,
  });
  return (
    <Page
      label="OVERVIEW"
      title="Laundry orders"
      subtitle="Search, track and manage every order from drop-off to pickup."
      actions={
        <ActionLink to="/orders/new" icon={Plus} tone="primary">
          New order
        </ActionLink>
      }
    >
      <Panel>
        <div className="toolbar">
          <SearchBox
            value={q}
            onChange={(v) => change("q", v)}
            placeholder="Search orders or customers"
          />
          <div>
            <select
              aria-label="Filter by status"
              value={filter}
              onChange={(e) => change("status", e.target.value)}
            >
              <option value="">All statuses</option>
              {[...STATUS, "Overdue"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Sort orders"
              value={order}
              onChange={(e) => change("sort", e.target.value)}
            >
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="pickup">Pickup date</option>
              <option value="total">Highest total</option>
            </select>
          </div>
        </div>
        <OrderTable rows={rows} />
      </Panel>
    </Page>
  );
}
