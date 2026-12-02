import { ServiceEditor } from "../pricing/components/ServiceEditor.jsx";
import { serviceRule } from "../../domain/pricing.js";
import { useState } from "react";
import { Pencil, Plus, Shirt } from "lucide-react";
import {
  useLaundryState,
  useMoney,
  useRole,
} from "../../app/providers/LaundryProvider.jsx";
import { search } from "../../domain/readModels.js";
import {
  Badge,
  Button,
  Page,
  Panel,
  SearchBox,
  Table,
} from "../../components/ui/index.js";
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
              render: (service) => {
                const pricing = serviceRule(service);
                if (pricing.model === "bracket")
                  return pricing.brackets.length + " weight brackets";
                return (
                  <strong>
                    {money(pricing.rate)} / {service.unit}
                  </strong>
                );
              },
            },
            {
              label: "Minimum",
              render: (service) => {
                const pricing = serviceRule(service);
                return pricing.minimumWeight
                  ? pricing.minimumWeight + " kg"
                  : money(pricing.minimumCharge);
              },
            },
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
        <ServiceEditor
          service={svc}
          expressFee={state.settings.express}
          onClose={() => setM(null)}
        />
      )}
    </Page>
  );
}
