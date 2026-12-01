import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, LayoutDashboard, ArrowRight } from "lucide-react";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";

const navLinks = [
  { label: "Home", id: "home" },
  { label: "About Us", id: "about" },
  { label: "How It Works", id: "how-it-works" },
  { label: "Terminals", id: "terminals" },
  { label: "Contact Us", id: "contact" },
];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();

  const goSection = (id) => {
    setOpen(false);
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 120);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const dashboardPath = isAdmin ? "/admin/dashboard" : "/driver/dashboard";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => goSection(link.id)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-gray-100 hover:text-ink"
              >
                {link.label}
              </button>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn-primary">
                <LayoutDashboard className="h-4 w-4" /> Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Driver Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Register <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
          <button className="rounded-lg p-2 text-ink hover:bg-gray-100 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <div className="border-t border-line bg-white px-4 pb-4 pt-2 lg:hidden">
            <div className="flex flex-col">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => goSection(link.id)}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-gray-50"
                >
                  {link.label}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {isAuthenticated ? (
                <Link to={dashboardPath} className="btn-primary col-span-2">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary" onClick={() => setOpen(false)}>
                    Driver Login
                  </Link>
                  <Link to="/register" className="btn-primary" onClick={() => setOpen(false)}>
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-line bg-white">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-1">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              A transparent, secure digital queue platform built for Ghana&apos;s Yellow-Yellow transport terminals.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link to="/register" className="hover:text-brand">Register as Driver</Link></li>
              <li><Link to="/login" className="hover:text-brand">Driver Login</Link></li>
              <li><Link to="/admin/login" className="hover:text-brand">Administrator Login</Link></li>
              <li><button onClick={() => goSection("how-it-works")} className="hover:text-brand">How It Works</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink">Company</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><button onClick={() => goSection("about")} className="hover:text-brand">About Us</button></li>
              <li><button onClick={() => goSection("terminals")} className="hover:text-brand">Terminals</button></li>
              <li><button onClick={() => goSection("contact")} className="hover:text-brand">Contact Us</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-ink">Legal</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link to="/legal" className="hover:text-brand">Privacy Policy</Link></li>
              <li><Link to="/legal" className="hover:text-brand">Terms &amp; Conditions</Link></li>
              <li><a href="tel:+233200000000" className="hover:text-brand">Support: 020 000 0000</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:px-6">
            <p>© {new Date().getFullYear()} Yellow-Yellow Digital Queue Management System. All rights reserved.</p>
            <p>Built for transparent transport terminal operations.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
