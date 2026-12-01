import {
  LayoutDashboard,
  Users,
  ListOrdered,
  Send,
  BarChart3,
  MessageSquare,
  UserCog,
  ClipboardList,
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
  const { terminal, isSuperAdmin } = useAuth();
  const navItems = [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/drivers", label: "Driver Records", icon: Users },
    { to: "/admin/queue", label: "Queue Management", icon: ListOrdered },
    { to: "/admin/departures", label: "Departures", icon: Send },
    { to: "/admin/analysis", label: "Data Analysis", icon: BarChart3 },
    { to: "/admin/messages", label: "Messages", icon: MessageSquare },
    { to: "/admin/create-account", label: "Create Account", icon: UserCog },
    { to: "/admin/audit-logs", label: "Audit Logs", icon: ClipboardList },
  ];
  return (
    <DashboardLayout
      navItems={navItems}
      accentLabel={isSuperAdmin ? "All terminals" : terminal?.stationName || "No terminal"}
      settingsPath="/admin/create-account"
      notificationsPath="/admin/messages"
    />
  );
}
