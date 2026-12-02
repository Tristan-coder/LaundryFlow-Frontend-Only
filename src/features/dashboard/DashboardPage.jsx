import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  PackageCheck,
  Plus,
  Sparkles,
  Wallet,
  WashingMachine,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  useLaundryState,
  useMoney,
  useRole,
} from "../../app/providers/LaundryProvider.jsx";
import { displayDate } from "../../domain/readModels.js";
import {
  ActionLink,
  InlineLink,
  Page,
  Panel,
  Stat,
} from "../../components/ui/index.js";
import { OrderTable } from "../orders/components/OrderTable.jsx";
import { Revenue } from "../../components/shared/charts/RevenueChart.jsx";
import { StatusMix } from "../../components/shared/charts/StatusMix.jsx";
import { WashArt } from "./components/WashArt.jsx";
import { Alerts } from "./components/PickupAlerts.jsx";
import { dashboardMetrics, revenueSeries } from "../../domain/analytics.js";
export function Dashboard() {
  const state = useLaundryState(),
    role = useRole(),
    money = useMoney(),
    [days, setDays] = useState(7);
  const now = new Date();
  const {
    today,
    receivedToday,
    awaiting,
    processing,
    ready,
    sales,
    paymentCount,
    alerts,
  } = dashboardMetrics(state.orders, state.payments, now);
  const rows = state.orders.slice(0, 5);
  return (
    <Page
      label="WORKSPACE OVERVIEW"
      title="Dashboard"
      subtitle="Here’s what’s happening at your laundry shop today."
      actions={
        <>
          <span className="date-pill">
            <CalendarDays size={16} />
            {displayDate(today, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </span>
          <ActionLink icon={Plus} tone="primary" to="/orders/new">
            New order
          </ActionLink>
        </>
      }
    >
      <section className="hero">
        <div className="hero-copy">
          <span>
            <Sparkles size={13} /> OPERATIONS CENTER
          </span>
          <h2>Good to see you, {role === "Admin" ? "Alex" : "Jamie"}.</h2>
          <p>Track orders, manage pickups, and keep every load moving.</p>
          <Link to="/orders">
            View order queue <ArrowRight size={15} />
          </Link>
        </div>
        <WashArt />
      </section>
      <div className="stats">
        <Stat
          icon={ClipboardList}
          label="Today’s orders"
          value={receivedToday}
          note={awaiting + " awaiting processing"}
        />
        <Stat
          icon={WashingMachine}
          tone="purple"
          label="In processing"
          value={processing}
          note="Washing, drying or finishing"
        />
        <Stat
          icon={PackageCheck}
          tone="green"
          label="Ready for pickup"
          value={ready}
          note={alerts.length + " overdue across all orders"}
        />
        <Stat
          icon={Wallet}
          tone="amber"
          label={role === "Admin" ? "Today’s sales" : "Payments today"}
          value={role === "Admin" ? money(sales, false) : paymentCount}
          note={
            role === "Admin" ? "Recorded payments" : "Payments recorded today"
          }
        />
      </div>
      <div className="charts-grid">
        {role === "Admin" ? (
          <Panel
            title="Revenue overview"
            subtitle="Payments collected over time"
            action={
              <select
                aria-label="Dashboard period"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              >
                <option value="7">Last 7 days</option>
                <option value="14">Last 14 days</option>
                <option value="30">Last 30 days</option>
              </select>
            }
          >
            <Revenue
              values={revenueSeries(state.payments, days, now)}
              count={days}
            />
          </Panel>
        ) : (
          <Panel
            title="Pickup alerts"
            subtitle="Expected pickup date has passed"
          >
            <Alerts orders={alerts} />
          </Panel>
        )}
        <Panel title="Order status" subtitle="Breakdown of all demo orders">
          <StatusMix orders={state.orders} />
        </Panel>
      </div>
      <Panel
        title="Recent orders"
        subtitle="Latest laundry activity"
        action={<InlineLink to="/orders">View all orders</InlineLink>}
      >
        <OrderTable rows={rows} />
      </Panel>
      {role === "Admin" && alerts.length > 0 && (
        <Panel
          title="Overdue pickup alerts"
          subtitle="Follow up on orders past their expected pickup date."
          action={
            <InlineLink to="/orders?status=Overdue">
              View overdue orders
            </InlineLink>
          }
        >
          <Alerts orders={alerts} />
        </Panel>
      )}
    </Page>
  );
}
