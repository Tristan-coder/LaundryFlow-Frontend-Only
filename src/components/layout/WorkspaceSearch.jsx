import { useState } from "react";
import { ClipboardList, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useLaundryState } from "../../app/providers/LaundryProvider.jsx";
import { lookup, search } from "../../domain/readModels.js";
import { Empty, Modal, SearchBox } from "../ui/index.js";

export function WorkspaceSearch({ open, onClose }) {
  const [q, setQ] = useState("");
  const state = useLaundryState();
  if (!open) return null;
  const orders = q.trim()
    ? state.orders
        .filter((o) =>
          search(
            q,
            o.id,
            o.serviceName,
            lookup(state.customers, o.customerId)?.name,
          ),
        )
        .slice(0, 5)
    : [];
  const customers = q.trim()
    ? state.customers
        .filter((c) => !c.archived && search(q, c.name, c.phone))
        .slice(0, 5)
    : [];
  return (
    <Modal title="Search workspace" onClose={onClose}>
      <SearchBox
        value={q}
        onChange={setQ}
        placeholder="Search order ID, customer or service"
      />
      <div className="search-results">
        {q.trim() ? (
          orders.length || customers.length ? (
            <>
              {orders.map((o) => (
                <Link key={o.id} to={"/orders/" + o.id} onClick={onClose}>
                  <ClipboardList size={16} />
                  <span>
                    {o.id} · {lookup(state.customers, o.customerId)?.name}
                  </span>
                </Link>
              ))}
              {customers.map((c) => (
                <Link
                  key={c.id}
                  to={"/customers?q=" + encodeURIComponent(c.name)}
                  onClick={onClose}
                >
                  <Users size={16} />
                  <span>{c.name}</span>
                </Link>
              ))}
            </>
          ) : (
            <Empty />
          )
        ) : (
          <p className="muted">
            Find an order or customer by name, ID, or service.
          </p>
        )}
      </div>
    </Modal>
  );
}
