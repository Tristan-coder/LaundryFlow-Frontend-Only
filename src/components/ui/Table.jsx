import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Actions.jsx";
import { Empty } from "./Empty.jsx";
export function Table({ rows, ...props }) {
  return <PaginatedTable key={rows.length} rows={rows} {...props} />;
}

function PaginatedTable({ columns, rows, pageSize = 10, onRow }) {
  const [index, setIndex] = useState(0);
  const last = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const p = Math.min(index, last);
  if (!rows.length) return <Empty />;
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.label} scope="col">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(p * pageSize, (p + 1) * pageSize).map((row) => (
              <tr
                key={row.id}
                onClick={onRow ? () => onRow(row) : undefined}
                className={onRow ? "clickable" : ""}
              >
                {columns.map((c) => (
                  <td key={c.label}>{c.render(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > pageSize && (
        <div className="pagination">
          <span>
            {p * pageSize + 1}–{Math.min((p + 1) * pageSize, rows.length)} of{" "}
            {rows.length} results
          </span>
          <div>
            <Button
              icon={ChevronLeft}
              aria-label="Previous page"
              disabled={!p}
              onClick={() => setIndex(p - 1)}
            />
            <Button
              icon={ChevronRight}
              aria-label="Next page"
              disabled={p === last}
              onClick={() => setIndex(p + 1)}
            />
          </div>
        </div>
      )}
    </>
  );
}
