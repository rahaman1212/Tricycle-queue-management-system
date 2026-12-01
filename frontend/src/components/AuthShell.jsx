import { Link } from "react-router-dom";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import Logo from "./Logo";

export default function AuthShell({ title, subtitle, children, sideTitle, sideText, bullets = [], footer }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-dark p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-20 top-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute -left-16 bottom-0 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-accent" /> Secure terminal access
          </span>
          <h2 className="mt-5 max-w-md text-3xl font-extrabold leading-tight text-white">{sideTitle}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">{sideText}</p>
          <ul className="mt-6 space-y-3">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-white/85">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                {b}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">© {new Date().getFullYear()} Yellow-Yellow Digital Queue System</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
          <p className="mt-8 text-center text-xs text-muted">
            <Link to="/" className="hover:text-brand">← Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
