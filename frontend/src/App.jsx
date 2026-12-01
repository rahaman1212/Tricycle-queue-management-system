import { Routes, Route } from "react-router-dom";
import PublicLayout from "./layouts/PublicLayout";
import DriverLayout from "./layouts/DriverLayout";
import AdminLayout from "./layouts/AdminLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

import Home from "./pages/public/Home";
import Register from "./pages/public/Register";
import DriverLogin from "./pages/public/DriverLogin";
import AdminLogin from "./pages/public/AdminLogin";
import ForgotPassword from "./pages/public/ForgotPassword";
import Legal from "./pages/public/Legal";
import NotFound from "./pages/public/NotFound";

import DriverDashboard from "./pages/driver/Dashboard";
import DriverIdentity from "./pages/driver/Identity";
import DriverQueue from "./pages/driver/Queue";
import DriverDepartures from "./pages/driver/Departures";
import DriverNotifications from "./pages/driver/Notifications";
import DriverSettings from "./pages/driver/Settings";

import AdminDashboard from "./pages/admin/Dashboard";
import AdminDrivers from "./pages/admin/Drivers";
import AdminQueue from "./pages/admin/Queue";
import AdminDepartures from "./pages/admin/Departures";
import AdminAnalysis from "./pages/admin/Analysis";
import AdminMessages from "./pages/admin/Messages";
import AdminCreateAccount from "./pages/admin/CreateAccount";
import AdminAuditLogs from "./pages/admin/AuditLogs";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<DriverLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/legal" element={<Legal />} />
      </Route>

      <Route element={<ProtectedRoute role="DRIVER" />}>
        <Route element={<DriverLayout />}>
          <Route path="/driver/dashboard" element={<DriverDashboard />} />
          <Route path="/driver/identity" element={<DriverIdentity />} />
          <Route path="/driver/queue" element={<DriverQueue />} />
          <Route path="/driver/departures" element={<DriverDepartures />} />
          <Route path="/driver/notifications" element={<DriverNotifications />} />
          <Route path="/driver/settings" element={<DriverSettings />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="ADMIN" />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/drivers" element={<AdminDrivers />} />
          <Route path="/admin/queue" element={<AdminQueue />} />
          <Route path="/admin/departures" element={<AdminDepartures />} />
          <Route path="/admin/analysis" element={<AdminAnalysis />} />
          <Route path="/admin/messages" element={<AdminMessages />} />
          <Route path="/admin/create-account" element={<AdminCreateAccount />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
