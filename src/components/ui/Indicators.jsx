import { initials } from "../../domain/readModels.js";
const colors = {
  Received: "slate",
  Washing: "blue",
  Drying: "amber",
  "Folding / Ironing": "purple",
  "Ready for Pickup": "green",
  Claimed: "teal",
  Cancelled: "red",
  Paid: "green",
  Partial: "amber",
  Unpaid: "slate",
  Express: "purple",
  Available: "green",
  Inactive: "slate",
  Admin: "purple",
  Staff: "blue",
};
export function Badge({ children, tone }) {
  return (
    <span className={"badge " + (tone || colors[children] || "slate")}>
      <i />
      {children}
    </span>
  );
}
export function Avatar({ name }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initials(name)}
    </span>
  );
}
