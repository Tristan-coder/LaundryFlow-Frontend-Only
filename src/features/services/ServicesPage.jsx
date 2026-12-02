import { useState } from "react";
import { Pencil, Plus, Shirt } from "lucide-react";
import {
  useLaundryState,
  useMoney,
  useRole,
} from "../../app/providers/LaundryProvider.jsx";
import { search, STATUS } from "../../domain/readModels.js";
import {
  Badge,
  Button,
  Field,
  Modal,
  Page,
  Panel,
  SearchBox,
  Table,
} from "../../components/ui/index.js";
import { ActionForm } from "../../components/shared/ActionForm.jsx";
export default function Services() {
  const state = useLaundryState(),
    role = useRole(),
    money = useMoney(),
    [m, setM] = useState(null),
    [q, setQ] = useState("");
  const rows = state.services.filter((s) => search(q, s.name, s.unit));
  const svc = m?.service;
  return (
    <Page
      label="MANAGEMENT"
      title="Services & pricing"
      subtitle="See laundry services, processing stages and configured rates."
      actions={
        role === "Admin" && (
          <Button icon={Plus} tone="primary" onClick={() => setM({})}>
            Add service
          </Button>
        )
      }
    >
      <Panel>
        <div className="toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="Search services" />
          {role === "Staff" && <Badge>View only</Badge>}
        </div>
        <Table
          rows={rows}
          columns={[
            {
              label: "Service",
              render: (s) => (
                <span className="person">
                  <span className="soft-icon">
                    <Shirt size={17} />
                  </span>
                  <strong>{s.name}</strong>
                </span>
              ),
            },
            {
              label: "Rate",
              render: (s) => (
                <strong>
                  {money(s.rate)} / {s.unit}
                </strong>
              ),
            },
            { label: "Minimum", render: (s) => money(s.min) },
            {
              label: "Processing steps",
              render: (s) =>
                s.steps.length ? s.steps.join(" → ") : "No processing steps",
            },
            {
              label: "Availability",
              render: (s) => (
                <Badge>{s.available ? "Available" : "Inactive"}</Badge>
              ),
            },
            ...(role === "Admin"
              ? [
                  {
                    label: "Edit",
                    render: (s) => (
                      <Button
                        tone="ghost"
                        icon={Pencil}
                        aria-label={"Edit " + s.name}
                        onClick={() => setM({ service: s })}
                      />
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Panel>
      {m && role === "Admin" && (
        <Modal
          title={svc ? "Edit service" : "New service"}
          onClose={() => setM(null)}
        >
          <p className="muted">Saved rates apply to new orders only.</p>
          <ActionForm
            type="saveService"
            readForm={(form) => ({
              ...Object.fromEntries(form),
              steps: form.getAll("steps"),
            })}
            id={svc?.id}
            success="Service saved"
            onClose={() => setM(null)}
          >
            <Field label="Service name">
              <input
                required
                name="name"
                maxLength="75"
                defaultValue={svc?.name}
              />
            </Field>
            <div className="field-grid">
              <Field label="Rate (₱)">
                <input
                  required
                  type="number"
                  min="0"
                  step=".01"
                  name="rate"
                  defaultValue={svc ? svc.rate / 100 : 0}
                />
              </Field>
              <Field label="Minimum charge (₱)">
                <input
                  required
                  type="number"
                  min="0"
                  step=".01"
                  name="min"
                  defaultValue={svc ? svc.min / 100 : 0}
                />
              </Field>
            </div>
            <Field label="Pricing unit">
              <select name="unit" defaultValue={svc?.unit || "kg"}>
                <option value="kg">Per kilogram</option>
                <option value="item">Per item</option>
                <option value="load">Per load</option>
                <option value="order">Per order</option>
              </select>
            </Field>
            <fieldset>
              <legend>Processing stages</legend>
              {STATUS.slice(1, 4).map((s) => (
                <label className="check" key={s}>
                  <input
                    type="checkbox"
                    name="steps"
                    value={s}
                    defaultChecked={!svc || svc.steps.includes(s)}
                  />
                  {s}
                </label>
              ))}
            </fieldset>
            <label className="check">
              <input
                type="checkbox"
                name="available"
                defaultChecked={svc?.available ?? true}
              />{" "}
              Available for new orders
            </label>
          </ActionForm>
        </Modal>
      )}
    </Page>
  );
}
