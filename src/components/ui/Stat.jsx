export function Stat({ icon: Icon, tone = "blue", label, value, note }) {
  return (
    <div className="panel stat">
      <span className={"stat-icon " + tone}>
        <Icon size={19} />
      </span>
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
