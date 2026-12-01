import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Building2, Lock, LogIn, ShieldCheck } from "lucide-react";
import AuthShell from "../../components/AuthShell";
import { Button, Input } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";

export default function AdminLogin() {
  const { loginAdmin, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && isAdmin) navigate("/admin/dashboard", { replace: true });
  }, [isAuthenticated, isAdmin, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.identifier.trim() || !form.password) {
      toast.error("Enter your station name or email and password");
      return;
    }
    setLoading(true);
    try {
      await loginAdmin(form.identifier.trim(), form.password);
      toast.success("Administrator access granted");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Administrator login"
      subtitle="Access your terminal dashboard, manage queues, and review reports."
      sideTitle="Run a transparent terminal."
      sideText="Administrators get live queue oversight, permanent departure records, audit trails, and powerful analytics."
      bullets={[
        "Monitor every driver in your terminal queue",
        "Record departures with accurate waiting times",
        "Export records and analyse daily, weekly, and monthly performance",
      ]}
      footer={
        <>
          Driver instead? <Link to="/login" className="link">Driver login</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          id="identifier"
          label="Station name or admin email"
          icon={Building2}
          value={form.identifier}
          onChange={(e) => setForm({ ...form, identifier: e.target.value })}
          placeholder="e.g. Kejetia Central Terminal"
          autoComplete="username"
        />
        <Input
          id="password"
          label="Password"
          type="password"
          icon={Lock}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Your password"
          autoComplete="current-password"
        />
        <Button type="submit" loading={loading} className="w-full">
          <LogIn className="h-4 w-4" /> Sign in to dashboard
        </Button>
        <div className="rounded-xl border border-line bg-canvas p-3 text-xs text-muted">
          <p className="flex items-center gap-1.5 font-semibold text-ink"><ShieldCheck className="h-3.5 w-3.5 text-brand" /> Demo administrator accounts</p>
          <p className="mt-1">Station: Kejetia Central Terminal · Password: Admin@123</p>
          <p>Super admin email: superadmin@yellowyellow.com · Password: Admin@123</p>
        </div>
      </form>
    </AuthShell>
  );
}
