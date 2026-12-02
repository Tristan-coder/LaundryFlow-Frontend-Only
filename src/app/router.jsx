import { lazy } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { useRole } from "./providers/LaundryProvider.jsx";
import { Layout } from "../components/layout/Layout.jsx";
import { Dashboard } from "../features/dashboard/DashboardPage.jsx";

const Orders = lazy(() => import("../features/orders/OrdersPage.jsx"));
const OrderForm = lazy(() => import("../features/orders/OrderFormPage.jsx"));
const OrderDetails = lazy(
  () => import("../features/orders/OrderDetailsPage.jsx"),
);
const Customers = lazy(() => import("../features/customers/CustomersPage.jsx"));
const Services = lazy(() => import("../features/services/ServicesPage.jsx"));
const Payments = lazy(() => import("../features/payments/PaymentsPage.jsx"));
const Pickup = lazy(() => import("../features/pickup/PickupPage.jsx"));
const Reports = lazy(() => import("../features/reports/ReportsPage.jsx"));
const ActivityLog = lazy(() => import("../features/activity/ActivityPage.jsx"));
const Staff = lazy(() => import("../features/staff/StaffPage.jsx"));
const SettingsPage = lazy(
  () => import("../features/settings/SettingsPage.jsx"),
);

function AdminRoute({ children }) {
  return useRole() === "Admin" ? children : <Navigate to="/" replace />;
}

export function AppRouter() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/new" element={<OrderForm />} />
          <Route path="orders/:id" element={<OrderDetails />} />
          <Route path="orders/:id/edit" element={<OrderForm />} />
          <Route path="customers" element={<Customers />} />
          <Route path="services" element={<Services />} />
          <Route path="payments" element={<Payments />} />
          <Route path="pickup" element={<Pickup />} />
          <Route path="reports" element={<Reports />} />
          <Route path="activity" element={<ActivityLog />} />
          <Route
            path="staff"
            element={
              <AdminRoute>
                <Staff />
              </AdminRoute>
            }
          />
          <Route
            path="settings"
            element={
              <AdminRoute>
                <SettingsPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
