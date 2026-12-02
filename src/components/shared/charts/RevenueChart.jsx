import { useState } from "react";
import { useMoney } from "../../../app/providers/LaundryProvider.jsx";
import { displayDate, sum } from "../../../domain/readModels.js";
export function Revenue({ values, count }) {
  const money = useMoney(),
    [highlight, setHighlight] = useState(null);
  const width = 660,
    height = 178,
    left = 56,
    right = 642,
    top = 12,
    base = 147;
  const max = Math.max(...values.map((x) => x.amount), 100000);
  const interval = 5 * 10 ** Math.floor(Math.log10(max / 20));
  const cap = Math.ceil(max / interval) * interval;
  const gap = (right - left) / Math.max(1, values.length - 1);
  const xs = (i) => (values.length === 1 ? (left + right) / 2 : left + gap * i);
  const ys = (v) => base - (base - top) * (v / cap);
  const points = values.map((v, i) => [xs(i), ys(v.amount)]);
  const d = points
    .map(([x, y], i) => [i ? "L" : "M", x, y].join(" "))
    .join(" ");
  const visible = highlight ?? values.length - 1;
  return (
    <div className="revenue">
      <div className="chart-value">
        <strong>
          {money(
            sum(values, (i) => i.amount),
            false,
          )}
        </strong>
        <span>
          <i /> Recorded sales
        </span>
      </div>
      <svg
        className="chart"
        viewBox={"0 0 " + width + " " + height}
        role="img"
        aria-label={
          "Sales by day, " +
          count +
          " days. " +
          values.map((v) => v.date + ": " + money(v.amount)).join("; ")
        }
      >
        <defs>
          <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity=".23" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((j) => {
          const val = (cap * j) / 3,
            y = ys(val);
          return (
            <g key={j}>
              <line
                x1={left}
                x2={right}
                y1={y}
                y2={y}
                stroke="#e8eef6"
                strokeDasharray={j ? "4 4" : undefined}
              />
              <text x={left - 10} y={y + 3} textAnchor="end">
                {val >= 100000
                  ? (val / 100000).toFixed(val % 100000 ? 1 : 0) + "k"
                  : Math.round(val / 100)}
              </text>
            </g>
          );
        })}
        {points.length > 1 && (
          <path
            d={
              d +
              " L " +
              points.at(-1)[0] +
              " " +
              base +
              " L " +
              points[0][0] +
              " " +
              base +
              " Z"
            }
            fill="url(#chart-fill)"
          />
        )}
        <path
          d={d}
          stroke="#2563eb"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {points.map(([x, y], i) => (
          <g
            key={values[i].date}
            onMouseEnter={() => setHighlight(i)}
            onMouseLeave={() => setHighlight(null)}
          >
            {(values.length < 10 || i % 5 === 0 || i === values.length - 1) && (
              <text x={x} y="169" textAnchor="middle">
                {displayDate(
                  values[i].date,
                  values.length <= 7
                    ? { weekday: "short" }
                    : { month: "short", day: "numeric" },
                )}
              </text>
            )}
            <circle
              cx={x}
              cy={y}
              r={i === visible ? 5 : 3}
              fill="white"
              stroke="#2563eb"
              strokeWidth="2"
            />
            <circle cx={x} cy={y} r="11" fill="transparent">
              <title>
                {displayDate(values[i].date)}: {money(values[i].amount)}
              </title>
            </circle>
          </g>
        ))}
      </svg>
      <div className="chart-foot">
        {displayDate(values[visible]?.date)}{" "}
        <strong>{money(values[visible]?.amount || 0)}</strong>
      </div>
    </div>
  );
}
