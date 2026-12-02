import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
export function Page({ label, title, subtitle, actions, children, back }) {
  return (
    <div className="page">
      {back && (
        <Link className="back-link" to={back}>
          <ArrowLeft size={15} /> Back
        </Link>
      )}
      <header className="page-head">
        <div>
          {label && <p className="eyebrow">{label}</p>}
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {actions && <div className="actions">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
export function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={"panel " + className}>
      {title && (
        <div className="panel-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
