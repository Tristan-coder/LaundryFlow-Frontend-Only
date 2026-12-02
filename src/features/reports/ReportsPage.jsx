import { Revenue } from "../../components/shared/charts/RevenueChart.jsx";
import { StatusMix } from "../../components/shared/charts/StatusMix.jsx";
import { useState } from "react";
import {
  ArrowDownToLine,
  ClipboardList,
  Clock3,
  PackageCheck,
  Wallet,
  WashingMachine,
} from "lucide-react";
import {
  useLaundryState,
  useMoney,
  useRole,
} from "../../app/providers/LaundryProvider.jsx";
import { sum } from "../../domain/readModels.js";
import { downloadCSV } from "../../lib/csv.js";
import { Button, Page, Panel, Stat, Table } from "../../components/ui/index.js";
import { reportMetrics } from "../../domain/analytics.js";
export default function Reports() {
  const state = useLaundryState(),
    role = useRole(),
    money = useMoney(),
    [period, setPeriod] = useState(7);
  const {
    today,
    orders,
    popular,
    amount,
    out,
    outstanding,
    claimed,
    processing,
    revenue,
    paymentCount,
  } = reportMetrics(state.orders, state.payments, period);
  const admin = role === "Admin";
  function save() {
    downloadCSV("laundryflow-report-" + today + ".csv", [
      [
        "Order ID",
        "Received",
        "Service",
        "Status",
        ...(admin ? ["Order total (PHP)", "Outstanding (PHP)"] : []),
      ],
      ...orders.map((o) => [
        o.id,
        o.received,
        o.serviceName,
        o.status,
        ...(admin
          ? [(o.total / 100).toFixed(2), (outstanding(o) / 100).toFixed(2)]
          : []),
      ]),
    ]);
  }
  return (
    <Page
      label="ANALYTICS"
      title="Reports"
      subtitle={
        admin
          ? "Monitor collected payments, outstanding balances, and service demand."
          : "Operational report. Financial totals are visible to Admin only."
      }
      actions={
        <>
          <select
            aria-label="Report period"
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
          >
            <option value="1">Today</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
          <Button icon={ArrowDownToLine} onClick={save}>
            Export CSV
          </Button>
        </>
      }
    >
      <div className="stats">
        <Stat
          icon={ClipboardList}
          label="Orders received"
          value={orders.length}
          note="In the selected period"
        />
        <Stat
          icon={PackageCheck}
          tone="green"
          label="Claimed orders"
          value={claimed}
          note="Of orders received in this period"
        />
        {admin ? (
          <>
            <Stat
              icon={Wallet}
              tone="blue"
              label="Collected revenue"
              value={money(amount, false)}
              note={paymentCount + " recorded payments"}
            />
            <Stat
              icon={Clock3}
              tone="amber"
              label="Outstanding"
              value={money(out, false)}
              note="Excludes cancelled orders"
            />
          </>
        ) : (
          <Stat
            icon={WashingMachine}
            tone="purple"
            label="Processing"
            value={processing}
            note="Currently in progress"
          />
        )}
      </div>
      {admin && (
        <Panel
          title="Collected revenue"
          subtitle="Cash, GCash and bank transfer demo records"
        >
          <Revenue values={revenue} count={period} />
        </Panel>
      )}
      <div className="charts-grid">
        <Panel
          title="Service popularity"
          subtitle="Non-cancelled orders by service"
        >
          <Table
            rows={popular}
            columns={[
              { label: "Service", render: (x) => x.name },
              { label: "Orders", render: (x) => <strong>{x.count}</strong> },
              {
                label: "Share",
                render: (x) => (
                  <div className="progressbar">
                    <i
                      style={{
                        width:
                          Math.round(
                            (x.count /
                              Math.max(
                                1,
                                sum(popular, (p) => p.count),
                              )) *
                              100,
                          ) + "%",
                      }}
                    />
                  </div>
                ),
              },
            ]}
          />
        </Panel>
        <Panel
          title="Status distribution"
          subtitle="Orders received during this period"
        >
          <StatusMix orders={orders} />
        </Panel>
      </div>
    </Page>
  );
}
