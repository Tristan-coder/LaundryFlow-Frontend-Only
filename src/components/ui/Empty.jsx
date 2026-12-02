import { Inbox } from "lucide-react";
export function Empty({
  title = "No results found",
  detail = "Try changing your search or filters.",
}) {
  return (
    <div className="empty">
      <Inbox size={27} />
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}
