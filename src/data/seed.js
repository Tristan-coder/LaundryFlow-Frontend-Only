import { legacyRule } from "../domain/pricing.js";
import { STATUS, day, charge } from "../domain/readModels.js";
export function seed(now = new Date()) {
  const steps = STATUS.slice(1, 4);
  const services = [
    ["Wash & Fold", 7000, "kg", steps],
    ["Wash, Dry & Fold", 9000, "kg", steps],
    ["Dry Only", 5000, "kg", ["Drying"]],
    ["Ironing", 1500, "item", ["Folding / Ironing"]],
    ["Bedding & Linens", 18000, "load", steps],
    ["Wash Only", 5500, "kg", ["Washing"]],
    ["Comforter", 12000, "item", steps],
  ].map(([name, rate, unit, steps], i) => ({
    id: "svc-" + i,
    name,
    rate,
    min: 0,
    unit,
    steps,
    available: true,
  }));
  services[0].pricing = { ...legacyRule(services[0]), minimumWeight: 3 };
  const names = [
    "Maria Santos",
    "Juan Dela Cruz",
    "Andrea Reyes",
    "Miguel Garcia",
    "Sofia Mendoza",
    "Paolo Bautista",
    "Camille Flores",
    "Rafael Aquino",
    "Isabel Torres",
    "Lucas Rivera",
    "Bianca Ramos",
    "Marco Villanueva",
    "Elena Castillo",
    "Nico Gonzales",
    "Patricia Navarro",
    "Daniel Cruz",
    "Alyssa Lim",
    "Enzo Morales",
    "Bea Villareal",
    "Francis Tan",
    "Carla Soriano",
    "Luis Domingo",
    "Diana Mercado",
    "Gabriel Pascual",
    "Lea Santiago",
    "Joaquin Romero",
    "Mika Fernandez",
    "Adrian Go",
    "Trisha Valdez",
    "Sam Lopez",
  ];
  const customers = names.map((name, i) => ({
    id: "c-" + i,
    name,
    phone: "0917 000 " + String(1000 + i),
    address: i % 3 === 0 ? "Demo address, Metro Manila" : "",
    since: day(-35 - i, now),
    archived: false,
  }));
  const orders = Array.from({ length: 75 }, (_, i) => {
    const svc = services[[0, 1, 2, 3, 0, 4, 5][i % 7]],
      offset = i < 12 ? 0 : -Math.ceil((i - 11) / 4);
    const quantity =
      svc.unit === "item"
        ? 8 + (i % 10)
        : svc.unit === "load"
          ? 1 + (i % 3)
          : 3 + ((i * 3) % 9) / 2;
    const fee = i % 7 === 4 ? 5000 : 0,
      discount = i % 13 === 7 ? 1500 : 0;
    const template = [
      "Washing",
      "Ready for Pickup",
      "Drying",
      "Received",
      "Folding / Ironing",
      "Ready for Pickup",
      "Claimed",
      "Received",
      "Ready for Pickup",
      "Washing",
      "Received",
      "Drying",
    ];
    let status =
      i < 12
        ? template[i]
        : i < 22 && i % 2 === 0
          ? "Ready for Pickup"
          : i % 19 === 0
            ? "Cancelled"
            : "Claimed";
    if (steps.includes(status) && !svc.steps.includes(status))
      status = svc.steps[0];
    return {
      id: "LF-" + (1075 - i),
      customerId: customers[i % 30].id,
      serviceId: svc.id,
      serviceName: svc.name,
      rate: svc.rate,
      min: 0,
      unit: svc.unit,
      steps: svc.steps,
      quantity,
      fee,
      discount,
      total: charge({ quantity, rate: svc.rate, fee, discount }).total,
      received: day(offset, now),
      pickup: day(
        i >= 12 && i < 22 && i % 2 === 0 ? offset + 1 : offset + 2,
        now,
      ),
      priority: fee ? "Express" : "Normal",
      notes: i === 0 ? "Fold separately and keep whites together." : "",
      status,
      claimedAt:
        status === "Claimed" ? day(Math.min(0, offset + 1), now) : null,
      createdAt: new Date(+now + offset * 86400000 - i * 900000).toISOString(),
    };
  });
  const payments = orders
    .filter((o, i) => o.status !== "Cancelled" && (i % 4 !== 3 || i < 3))
    .slice(0, 50)
    .map((o, i) => ({
      id: "RCPT-" + (2050 - i),
      orderId: o.id,
      amount: i % 5 === 1 ? Math.round(o.total / 2) : o.total,
      method: i % 3 === 0 ? "GCash" : "Cash",
      day: o.received,
      at: o.createdAt,
    }));
  const staff = [
    ["Alex Reyes", "Admin"],
    ["Jamie Cruz", "Staff"],
    ["Pat Rivera", "Staff"],
    ["Sam Garcia", "Staff"],
  ].map(([name, role], i) => ({
    id: "s-" + i,
    name,
    email: name.toLowerCase().replace(" ", ".") + "@laundryflow.example",
    role,
    active: i !== 3,
  }));
  const activity = Array.from({ length: 100 }, (_, i) => ({
    id: "a-" + i,
    label: [
      "Order created",
      "Status updated",
      "Payment recorded",
      "Order claimed",
    ][i % 4],
    detail: orders[i % 75].id,
    actor: staff[i % 3].name,
    role: staff[i % 3].role,
    at: new Date(+now - i * 2700000).toISOString(),
  }));
  return {
    schema: 1,
    counter: 1076,
    orders,
    customers,
    services,
    payments,
    staff,
    activity,
    settings: {
      business: "LaundryFlow Studio",
      contact: "",
      address: "",
      express: 5000,
      opens: "08:00",
      closes: "19:00",
      defaultService: "svc-0",
      currencyDisplay: "symbol",
    },
  };
}
