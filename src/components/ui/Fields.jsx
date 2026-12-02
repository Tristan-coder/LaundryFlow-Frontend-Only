import { Search, AlertTriangle } from "lucide-react";
export function SearchBox({ value, onChange, placeholder = "Search…" }) {
  return (
    <label className="input-search">
      <Search size={16} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function ErrorText({ children }) {
  return children ? (
    <div className="message error" role="alert">
      <AlertTriangle size={17} />
      {children}
    </div>
  ) : null;
}
