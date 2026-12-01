import { Link } from "react-router-dom";

export default function Logo({ to = "/", light = false, compact = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white shadow-sm">
        <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden="true">
          <path d="M12 40h40l-4-12a6 6 0 0 0-5.7-4.2H21.7A6 6 0 0 0 16 28l-4 12z" fill="#F4C542" />
          <circle cx="21" cy="43" r="5" fill="#fff" />
          <circle cx="43" cy="43" r="5" fill="#fff" />
          <circle cx="21" cy="43" r="2" fill="#16834A" />
          <circle cx="43" cy="43" r="2" fill="#16834A" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className={`block text-base font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>
            Yellow<span className="text-accent">-</span>Yellow
          </span>
          <span className={`block text-[11px] font-medium ${light ? "text-white/70" : "text-muted"}`}>
            Digital Queue System
          </span>
        </span>
      )}
    </Link>
  );
}
