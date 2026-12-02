import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLaundryState } from "../../../app/providers/LaundryProvider.jsx";
import { cents, charge, day, lookup } from "../../../domain/readModels.js";
import { nextOrderId, orderFee } from "../../../domain/orders.js";
import { useCommand } from "../../../hooks/useCommand.js";

export function useOrderEditor(order) {
  const state = useLaundryState(),
    navigate = useNavigate(),
    [params] = useSearchParams();
  const [fields, setFields] = useState(() => ({
    customerId: order?.customerId || params.get("customer") || "",
    serviceId:
      order?.serviceId ||
      (lookup(state.services, state.settings.defaultService)?.available
        ? state.settings.defaultService
        : state.services.find((s) => s.available)?.id) ||
      "",
    quantity: order?.quantity ?? "",
    received: order?.received || day(),
    pickup: order?.pickup || day(2),
    priority: order?.priority || "Normal",
    notes: order?.notes || "",
    discount: order ? order.discount / 100 : 0,
    initialPayment: "",
    method: "Cash",
  }));
  const { commit, error } = useCommand();
  const setField = (k, v) => setFields((fields) => ({ ...fields, [k]: v }));
  const fieldProps = (k) => ({
    value: fields[k],
    onChange: (e) => setField(k, e.target.value),
  });
  const service = lookup(state.services, fields.serviceId),
    priceSource = service && service.id === order?.serviceId ? order : service;
  const fee = orderFee(fields.priority, order, state.settings.express);
  const price = charge({
    quantity: fields.quantity,
    rate: priceSource?.rate || 0,
    min: priceSource?.min || 0,
    fee,
    discount: cents(fields.discount || 0),
  });
  const id = order?.id ?? nextOrderId(state.counter);
  function submitOrder(e) {
    e.preventDefault();
    const updated = commit(
      "saveOrder",
      { ...fields, id: order?.id },
      order ? "Order updated" : "Order created",
    );
    if (updated) navigate("/orders/" + (order?.id || updated.orders[0].id));
  }
  const customers = state.customers.filter(
    (customer) => !customer.archived || customer.id === order?.customerId,
  );
  const services = state.services.filter(
    (service) => service.available || service.id === order?.serviceId,
  );
  return {
    fields,
    fieldProps,
    setField,
    price,
    priceSource,
    id,
    error,
    submitOrder,
    customers,
    services,
  };
}
