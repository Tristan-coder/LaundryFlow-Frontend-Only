export const csvCell = (value) => {
  const safe = String(value ?? "").replace(/^[\s]*[=+\-@]/, "'$&");
  return '"' + safe.replace(/"/g, '""') + '"';
};
export function downloadCSV(name, rows) {
  const data =
    "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob([data], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
