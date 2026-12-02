import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  useLaundryState,
  useRole,
} from "../../../app/providers/LaundryProvider.jsx";
import { day, lookup } from "../../../domain/readModels.js";
import { nextOrderId, orderFee } from "../../../domain/orders.js";
import {
  orderLines,
  priceChanged,
  priceOrderLines,
  summarizeQuote,
} from "../../../domain/orderPricing.js";
import { newId } from "../../../domain/validation.js";
import { useCommand } from "../../../hooks/useCommand.js";

export function useOrderEditor(order) {
  const state = useLaundryState();
  const role = useRole();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const defaultService = lookup(state.services, state.settings.defaultService)
    ?.available
    ? state.settings.defaultService
    : (state.services.find((service) => service.available)?.id ?? "");
  const makeLine = () => ({
    id: newId("line"),
    serviceId: defaultService,
    quantity: lookup(state.services, defaultService)?.unit === "order" ? 1 : "",
  });
  const [fields, setFields] = useState(() => ({
    customerId: order?.customerId || params.get("customer") || "",
    lines: order
      ? orderLines(order).map(({ id, serviceId, actual }) => ({
          id,
          serviceId,
          quantity: actual,
        }))
      : [makeLine()],
    received: order?.received || day(),
    pickup: order?.pickup || day(2),
    priority: order?.priority || "Normal",
    notes: order?.notes || "",
    discount: (order?.discountValue ?? order?.discount ?? 0) / 100,
    discountMode: order?.discountMode ?? "fixed",
    initialPayment: "",
    adjustmentReason: "",
    method: "Cash",
  }));
  const [requestId] = useState(() => newId("order"));
  const { commit, error } = useCommand();
  const setField = (key, value) =>
    setFields((current) => ({ ...current, [key]: value }));
  const fieldProps = (key) => ({
    value: fields[key],
    onChange: (event) => setField(key, event.target.value),
  });
  const changeLines = (updater) =>
    setFields((current) => ({ ...current, lines: updater(current.lines) }));
  const addLine = () => changeLines((lines) => [...lines, makeLine()]);
  const removeLine = (id) =>
    changeLines((lines) => lines.filter((line) => line.id !== id));
  const changeLine = (id, key, value) =>
    changeLines((lines) =>
      lines.map((line) => {
        if (line.id !== id) return line;
        if (
          key === "serviceId" &&
          lookup(state.services, value)?.unit === "order"
        )
          return { ...line, serviceId: value, quantity: 1 };
        return { ...line, [key]: value };
      }),
    );
  let quote;
  let quoteError;
  try {
    const lines = priceOrderLines(fields.lines, state.services, order);
    const fee = orderFee(fields.priority, order, state.settings.express);
    quote = summarizeQuote(
      lines,
      fee,
      fields.discountMode,
      fields.discount === "" ? 0 : fields.discount,
    );
  } catch (failure) {
    quoteError = failure.message;
  }

  const id = order?.id ?? nextOrderId(state.counter);
  function submitOrder(event) {
    event.preventDefault();
    const updated = commit(
      "saveOrder",
      { ...fields, id: order?.id, requestId },
      order ? "Order updated" : "Order created",
    );
    if (updated)
      navigate(
        "/orders/" +
          (order?.id ||
            updated.orders.find((row) => row.requestId === requestId)?.id ||
            updated.orders[0].id),
      );
  }
  return {
    fields,
    fieldProps,
    setField,
    quote,
    quoteError,
    id,
    error,
    submitOrder,
    customers: state.customers.filter(
      (customer) => !customer.archived || customer.id === order?.customerId,
    ),
    services: state.services,
    addLine,
    removeLine,
    changeLine,
    canAdjust: !order || role === "Admin",
    canChangeServices:
      !order || (role === "Admin" && order.status === "Received"),
    adjustmentNeeded: Boolean(quote && priceChanged(order, quote)),
  };
}
