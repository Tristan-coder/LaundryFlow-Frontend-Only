import { active, day } from "./readModels.js";

const processingStatuses = new Set(["Washing", "Drying", "Folding / Ironing"]);

export function countBy(rows, keyFor, amountFor = () => 1) {
  const totals = new Map();
  for (const row of rows) {
    const key = keyFor(row);
    totals.set(key, (totals.get(key) ?? 0) + amountFor(row));
  }
  return totals;
}

export function revenueSeries(payments, count, now = new Date()) {
  const revenueByDay = countBy(
    payments,
    (payment) => payment.day,
    (payment) => payment.amount,
  );
  return Array.from({ length: count }, (_, index) => {
    const date = day(index - count + 1, now);
    return { date, amount: revenueByDay.get(date) ?? 0 };
  });
}

export function dashboardMetrics(orders, payments, now = new Date()) {
  const today = day(0, now);
  const metrics = {
    today,
    receivedToday: 0,
    awaiting: 0,
    processing: 0,
    ready: 0,
    paymentCount: 0,
    sales: 0,
    alerts: [],
  };
  for (const order of orders) {
    if (order.received === today) {
      metrics.receivedToday++;
      if (order.status === "Received") metrics.awaiting++;
    }
    if (processingStatuses.has(order.status)) metrics.processing++;
    if (order.status === "Ready for Pickup") metrics.ready++;
    if (active(order) && order.pickup < today) metrics.alerts.push(order);
  }
  for (const payment of payments) {
    if (payment.day !== today) continue;
    metrics.paymentCount++;
    metrics.sales += payment.amount;
  }
  return metrics;
}

export function reportMetrics(allOrders, payments, period, now = new Date()) {
  const today = day(0, now);
  const since = day(1 - period, now);
  const orders = allOrders.filter(
    (order) => order.received >= since && order.received <= today,
  );
  const paidByOrder = countBy(
    payments,
    (payment) => payment.orderId,
    (payment) => payment.amount,
  );
  const outstanding = (order) =>
    Math.max(0, order.total - (paidByOrder.get(order.id) ?? 0));
  const counts = new Map();
  for (const order of orders) {
    const names = new Set(
      order.lines?.map((line) => line.serviceName) ?? [order.serviceName],
    );
    for (const name of names)
      counts.set(
        name,
        (counts.get(name) ?? 0) + (order.status === "Cancelled" ? 0 : 1),
      );
  }
  const popular = [...counts]
    .map(([name, count], id) => ({ id, name, count }))
    .sort((a, b) => b.count - a.count);
  const totalOutstanding = orders.reduce(
    (total, order) =>
      total + (order.status === "Cancelled" ? 0 : outstanding(order)),
    0,
  );
  let amount = 0;
  let paymentCount = 0;
  for (const payment of payments) {
    if (payment.day < since || payment.day > today) continue;
    amount += payment.amount;
    paymentCount++;
  }
  return {
    today,
    orders,
    popular,
    amount,
    paymentCount,
    out: totalOutstanding,
    outstanding,
    claimed: orders.filter((order) => order.status === "Claimed").length,
    processing: orders.filter((order) => processingStatuses.has(order.status))
      .length,
    revenue: revenueSeries(payments, period, now),
  };
}
