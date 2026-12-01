import { Link } from "react-router-dom";
import { Bus } from "lucide-react";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4">
      <div className="text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand">
          <Bus className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-muted">The page you are looking for does not exist or has been moved.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/" className="btn-primary">Back to home</Link>
          <Link to="/login" className="btn-secondary">Driver login</Link>
        </div>
      </div>
    </div>
  );
}
