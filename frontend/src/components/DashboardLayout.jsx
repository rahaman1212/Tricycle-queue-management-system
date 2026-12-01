import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, LogOut, Menu, Settings, X } from "lucide-react";
import Logo from "../components/Logo";
import { Avatar } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { getSocket } from "../services/socket";

export default function DashboardLayout({ navItems, accentLabel, settingsPath, notificationsPath }) {
  const { user, terminal, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const menuRef = useRef(null);

  useEffect(() => {
    setSidebarOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadUnread() {
      try {
        if (role === "DRIVER") {
          const { data } = await api.get("/notifications?limit=1");
          if (active) setUnread(data.unread || 0);
        } else {
          const { data } = await api.get("/admin/messages");
          if (active) setUnread(data.unread || 0);
        }
      } catch (_) {
        /* ignore */
      }
    }
    loadUnread();
    const interval = setInterval(loadUnread, 60000);
    const socket = getSocket();
    const handler = () => loadUnread();
    if (socket) socket.on("notification", handler);
    return () => {
      active = false;
      clearInterval(interval);
      if (socket) socket.off("notification", handler);
    };
  }, [role, location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate(role === "DRIVER" ? "/login" : "/admin/login", { replace: true });
  };

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo to={role === "DRIVER" ? "/driver/dashboard" : "/admin/dashboard"} light />
        <button className="lg:hidden text-white/70 hover:text-white" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>
      {accentLabel && (
        <div className="mx-4 mb-4 rounded-xl bg-white/10 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">Active Terminal</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-white">{accentLabel}</p>
        </div>
      )}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? "bg-white text-brand-dark shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-gradient-to-b from-brand-dark to-brand lg:block">{sidebar}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] bg-gradient-to-b from-brand-dark to-brand shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-muted hover:bg-gray-100 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-muted">{today}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => navigate(notificationsPath)}
              className="relative rounded-xl p-2.5 text-muted hover:bg-gray-100 hover:text-ink"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-ink">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl p-1.5 pr-2 hover:bg-gray-100"
              >
                <Avatar name={user?.fullName} className="h-9 w-9" />
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[140px] truncate text-sm font-semibold text-ink">{user?.fullName}</span>
                  <span className="block text-[11px] text-muted">{terminal?.stationName || role}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-muted" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
                  <div className="border-b border-line px-4 py-3">
                    <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
                    <p className="truncate text-xs text-muted">{user?.email || user?.phoneNumber}</p>
                  </div>
                  <button
                    onClick={() => navigate(settingsPath)}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-ink hover:bg-gray-50"
                  >
                    <Settings className="h-4 w-4 text-muted" /> Settings
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
