import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { useLaundryState } from "../../app/providers/LaundryProvider.jsx";
import {
  Avatar,
  Badge,
  Button,
  Field,
  Modal,
  Page,
  Panel,
  Table,
} from "../../components/ui/index.js";
import { ActionForm } from "../../components/shared/ActionForm.jsx";
export default function Staff() {
  const state = useLaundryState(),
    [m, setM] = useState(null),
    s = m?.staff;
  return (
    <Page
      label="SYSTEM"
      title="Staff management"
      subtitle="Manage demo user profiles and their assigned roles."
      actions={
        <Button icon={Plus} tone="primary" onClick={() => setM({})}>
          Add staff
        </Button>
      }
    >
      <Panel
        title="Staff directory"
        subtitle="Profiles are local records. They do not sign in or grant real access."
      >
        <Table
          rows={state.staff}
          columns={[
            {
              label: "Name",
              render: (s) => (
                <span className="person">
                  <Avatar name={s.name} />
                  <strong>{s.name}</strong>
                </span>
              ),
            },
            { label: "Email", render: (s) => s.email },
            { label: "Role", render: (s) => <Badge>{s.role}</Badge> },
            {
              label: "Status",
              render: (s) => (
                <Badge>{s.active ? "Available" : "Inactive"}</Badge>
              ),
            },
            {
              label: "Edit",
              render: (s) => (
                <Button
                  tone="ghost"
                  icon={Pencil}
                  aria-label={"Edit " + s.name}
                  onClick={() => setM({ staff: s })}
                />
              ),
            },
          ]}
        />
      </Panel>
      {m && (
        <Modal
          title={s ? "Edit staff profile" : "Add staff profile"}
          onClose={() => setM(null)}
        >
          <ActionForm
            type="saveStaff"
            id={s?.id}
            success="Staff profile saved"
            onClose={() => setM(null)}
          >
            <Field label="Full name">
              <input
                name="name"
                required
                maxLength="90"
                defaultValue={s?.name}
              />
            </Field>
            <Field label="Email">
              <input
                name="email"
                type="email"
                required
                defaultValue={s?.email}
              />
            </Field>
            <Field label="Role">
              <select name="role" defaultValue={s?.role || "Staff"}>
                <option>Staff</option>
                <option>Admin</option>
              </select>
            </Field>
            <label className="check">
              <input
                type="checkbox"
                name="active"
                defaultChecked={s?.active ?? true}
              />{" "}
              Active profile
            </label>
          </ActionForm>
        </Modal>
      )}
    </Page>
  );
}
