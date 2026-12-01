import { LayoutDashboard, BadgeCheck, ListOrdered, Send, Bell, Settings } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/driver/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/driver/identity", label: "My Identity", icon: BadgeCheck },
  { to: "/driver/queue", label: "Queue", icon: ListOrdered },
  { to: "/driver/departures", label: "Departures", icon: Send },
  { to: "/driver/notifications", label: "Notifications", icon: Bell },
  { to: "/driver/settings", label: "Settings", icon: Settings },
];

export default function DriverLayout() {
  const { terminal } = useAuth();
  return (
    <DashboardLayout
      navItems={navItems}
      accentLabel={terminal?.stationName || "No terminal selected"}
      settingsPath="/driver/settings"
      notificationsPath="/driver/notifications"
    />
  );
}
