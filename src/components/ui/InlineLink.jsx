import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
export function InlineLink({ to, children }) {
  return (
    <Link to={to} className="inline-link">
      {children}
      <ArrowRight size={15} />
    </Link>
  );
}
