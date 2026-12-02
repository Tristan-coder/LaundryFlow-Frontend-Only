import { Link } from "react-router-dom";
export function Button({ children, icon: Icon, tone = "secondary", ...props }) {
  return (
    <button type="button" className={"btn " + tone} {...props}>
      {Icon && <Icon size={16} />} {children}
    </button>
  );
}
export function ActionLink({ to, icon: Icon, tone = "secondary", children }) {
  return (
    <Link className={"btn " + tone} to={to}>
      {Icon && <Icon size={16} />} {children}
    </Link>
  );
}
