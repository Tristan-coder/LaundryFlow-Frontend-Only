import { useState } from "react";
import { Activity as ActivityIcon } from "lucide-react";
import {
  useLaundryState,
  useRole,
} from "../../app/providers/LaundryProvider.jsx";
import { search } from "../../domain/readModels.js";
import {
  Avatar,
  Badge,
  Page,
  Panel,
  SearchBox,
  Table,
} from "../../components/ui/index.js";
export default function ActivityLog() {
  const state = useLaundryState(),
    role = useRole(),
    [q, setQ] = useState("");
  const rows = state.activity.filter(
    (a) =>
      (role === "Admin" ||
        (a.role === "Staff" &&
          ![
            "Payment recorded",
            "Service settings updated",
            "Staff profile saved",
            "Business settings updated",
          ].includes(a.label))) &&
      search(q, a.label, a.detail, a.actor),
  );
  return (
    <Page
      label="ANALYTICS"
      title="Activity logs"
      subtitle={
        role === "Admin"
          ? "Review changes made in this browser. This log is not a secure audit trail."
          : "Staff view shows operational actions by staff only."
      }
    >
      <Panel>
        <div className="toolbar">
          <SearchBox
            value={q}
            onChange={setQ}
            placeholder="Search actions or users"
          />
        </div>
        <Table
          rows={rows}
          columns={[
            {
              label: "Action",
              render: (r) => (
                <span className="person">
                  <span className="soft-icon">
                    <ActivityIcon size={16} />
                  </span>
                  <strong>{r.label}</strong>
                </span>
              ),
            },
            { label: "Details", render: (r) => r.detail },
            {
              label: "User",
              render: (r) => (
                <span className="person">
                  <Avatar name={r.actor} />
                  {r.actor}
                </span>
              ),
            },
            { label: "Role", render: (r) => <Badge>{r.role}</Badge> },
            {
              label: "Time (Manila)",
              render: (r) =>
                new Date(r.at).toLocaleString("en-PH", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Manila",
                }),
            },
          ]}
        />
      </Panel>
    </Page>
  );
}
