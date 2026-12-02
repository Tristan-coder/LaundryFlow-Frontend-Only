import { STATUS } from "../../../domain/readModels.js";
import { countBy } from "../../../domain/analytics.js";

const stateColors = [
  "#94a3b8",
  "#2563eb",
  "#f59e0b",
  "#8b5cf6",
  "#16a34a",
  "#0d9488",
  "#e11d48",
];
export function StatusMix({ orders }) {
  let offset = 0;
  const statusCounts = countBy(orders, (order) => order.status);
  const counts = STATUS.map((label, i) => ({
    label,
    n: statusCounts.get(label) ?? 0,
    color: stateColors[i],
  }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const gradient = counts
    .map((x) => {
      const start = offset;
      offset += (x.n / orders.length) * 100;
      return x.color + " " + start + "% " + offset + "%";
    })
    .join(",");
  return (
    <div className="mix">
      <div
        className="ring"
        style={{
          background: counts.length
            ? "conic-gradient(" + gradient + ")"
            : "#ecf1f7",
        }}
      >
        <div>
          <strong>{orders.length}</strong>
          <small>Total orders</small>
        </div>
      </div>
      <div className="legend">
        {counts.map((x) => (
          <div key={x.label}>
            <i style={{ background: x.color }} />
            <span>{x.label}</span>
            <b>{x.n}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
