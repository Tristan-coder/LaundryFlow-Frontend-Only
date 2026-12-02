import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Archive, Pencil, Plus } from "lucide-react";
import {
  useDispatch,
  useLaundryState,
} from "../../app/providers/LaundryProvider.jsx";
import { displayDate, search } from "../../domain/readModels.js";
import {
  ActionLink,
  Avatar,
  Badge,
  Button,
  Confirm,
  Empty,
  Modal,
  Page,
  Panel,
  SearchBox,
  Table,
} from "../../components/ui/index.js";
import { CustomerModal } from "./components/CustomerModal.jsx";
export default function Customers() {
  const state = useLaundryState(),
    dispatch = useDispatch(),
    [params, setParams] = useSearchParams(),
    [m, setM] = useState(null),
    [showArchived, setArchived] = useState(false);
  const q = params.get("q") || "";
  const rows = state.customers.filter(
    (c) => (showArchived || !c.archived) && search(q, c.name, c.phone),
  );
  const orders = m?.customer
    ? state.orders.filter((o) => o.customerId === m.customer.id)
    : [];
  return (
    <Page
      label="MANAGEMENT"
      title="Customers"
      subtitle="Keep customer profiles and laundry history in one place."
      actions={
        <Button
          icon={Plus}
          tone="primary"
          onClick={() => setM({ type: "edit" })}
        >
          Add customer
        </Button>
      }
    >
      <Panel>
        <div className="toolbar">
          <SearchBox
            value={q}
            onChange={(v) => setParams(v ? { q: v } : {}, { replace: true })}
            placeholder="Search by name or mobile number"
          />
          <label className="check">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setArchived(e.target.checked)}
            />{" "}
            Include archived
          </label>
        </div>
        <Table
          rows={rows}
          columns={[
            {
              label: "Customer",
              render: (c) => (
                <button
                  className="text-btn person"
                  onClick={() => setM({ type: "history", customer: c })}
                >
                  <Avatar name={c.name} />
                  <strong>{c.name}</strong>
                  {c.archived && <Badge>Archived</Badge>}
                </button>
              ),
            },
            { label: "Mobile", render: (c) => c.phone },
            { label: "Registered", render: (c) => displayDate(c.since) },
            {
              label: "Orders",
              render: (c) =>
                state.orders.filter((o) => o.customerId === c.id).length,
            },
            {
              label: "Actions",
              render: (c) => (
                <div className="row-actions">
                  <Button
                    tone="ghost"
                    onClick={() => setM({ type: "history", customer: c })}
                  >
                    History
                  </Button>
                  {!c.archived && (
                    <Button
                      icon={Pencil}
                      tone="ghost"
                      aria-label={"Edit " + c.name}
                      onClick={() => setM({ type: "edit", customer: c })}
                    />
                  )}
                </div>
              ),
            },
          ]}
        />
      </Panel>
      {m?.type === "edit" && (
        <CustomerModal customer={m.customer} onClose={() => setM(null)} />
      )}
      {m?.type === "history" && (
        <Modal title={m.customer.name} onClose={() => setM(null)}>
          <p className="muted">
            {m.customer.phone}
            {m.customer.address ? " · " + m.customer.address : ""}
          </p>
          <div className="history-list">
            {orders.length ? (
              orders.map((o) => (
                <Link key={o.id} to={"/orders/" + o.id}>
                  <strong>{o.id}</strong>
                  <span>{o.serviceName}</span>
                  <Badge>{o.status}</Badge>
                </Link>
              ))
            ) : (
              <Empty
                title="No laundry orders yet"
                detail="This customer’s orders will appear here."
              />
            )}
          </div>
          {!m.customer.archived && (
            <div className="form-actions">
              <Button
                tone="ghost"
                icon={Archive}
                onClick={() => setM({ ...m, type: "archive" })}
              >
                Archive
              </Button>
              <ActionLink
                tone="primary"
                icon={Plus}
                to={"/orders/new?customer=" + m.customer.id}
              >
                New order
              </ActionLink>
            </div>
          )}
        </Modal>
      )}
      {m?.type === "archive" && (
        <Confirm
          title={"Archive " + m.customer.name + "?"}
          description="The customer won’t appear in new order selections. Existing order and payment history is preserved."
          label="Archive customer"
          onClose={() => setM(null)}
          onConfirm={() =>
            dispatch(
              "archiveCustomer",
              { id: m.customer.id },
              "Customer archived",
            )
          }
        />
      )}
    </Page>
  );
}
