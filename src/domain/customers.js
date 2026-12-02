import { day, lookup } from "./readModels.js";
import { check, newId, phoneKey } from "./validation.js";

export function saveCustomer({ state: s, data, now, log }) {
  const name = data.name?.trim() || "",
    phone = data.phone?.trim() || "";
  check(name.length >= 2, "Enter the customer’s full name.");
  check(
    /^\+?[\d ().-]+$/.test(phone) &&
      phoneKey(phone).length >= 7 &&
      phoneKey(phone).length <= 15,
    "Enter a valid mobile number.",
  );
  check(
    !s.customers.some(
      (c) =>
        c.id !== data.id &&
        !c.archived &&
        phoneKey(c.phone) === phoneKey(phone),
    ),
    "This mobile number already belongs to a customer.",
  );
  const old = lookup(s.customers, data.id);
  check(!data.id || old, "Customer not found.");
  const c = {
    id: old?.id ?? newId("customer"),
    name,
    phone,
    address: data.address?.trim() || "",
    since: old?.since ?? day(0, now),
    archived: false,
  };
  if (old) Object.assign(old, c);
  else s.customers.unshift(c);
  log(old ? "Customer updated" : "Customer added", name);
}
export function archiveCustomer({ state: s, data, log }) {
  const c = lookup(s.customers, data.id);
  check(c, "Customer not found.");
  c.archived = true;
  log("Customer archived", c.name);
}
