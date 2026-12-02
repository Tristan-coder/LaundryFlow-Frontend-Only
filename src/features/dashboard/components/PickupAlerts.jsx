import { ArrowRight, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import { useLaundryState } from "../../../app/providers/LaundryProvider.jsx";
import { displayDate, lookup } from "../../../domain/readModels.js";
export function Alerts({ orders }) {
  const state = useLaundryState();
  return (
    <div className="alerts-list">
      {orders.length ? (
        orders.slice(0, 5).map((o) => (
          <Link key={o.id} to={"/orders/" + o.id}>
            <Clock3 size={17} />
            <span>
              <strong>
                {o.id} · {lookup(state.customers, o.customerId)?.name}
              </strong>
              <small>Due {displayDate(o.pickup)}</small>
            </span>
            <ArrowRight size={15} />
          </Link>
        ))
      ) : (
        <p className="muted">No pickups are overdue.</p>
      )}
    </div>
  );
}
