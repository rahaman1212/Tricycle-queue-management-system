import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { KeyRound, Lock, LogIn, Mail, ShieldCheck, Smartphone } from "lucide-react";
import AuthShell from "../../components/AuthShell";
import { Button, Input } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";

export default function DriverLogin() {
  const { loginDriver, verifyMfa, isAuthenticated, isDriver } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    identifier: location.state?.identifier || localStorage.getItem("yy_last_identifier") || "",
    password: "",
  });
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mfa, setMfa] = useState(null);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (isAuthenticated && isDriver) navigate("/driver/dashboard", { replace: true });
  }, [isAuthenticated, isDriver, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.identifier.trim() || !form.password) {
      toast.error("Enter your login details");
      return;
    }
    setLoading(true);
    try {
      const result = await loginDriver(form.identifier.trim(), form.password);
      if (remember) localStorage.setItem("yy_last_identifier", form.identifier.trim());
      else localStorage.removeItem("yy_last_identifier");
      if (result.mfaRequired) {
        setMfa(result);
        setCode("");
        toast.success("Verification code sent to your account");
        return;
      }
      toast.success("Welcome back!");
      navigate("/driver/dashboard", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const submitCode = async (e) => {
    e.preventDefault();
    if (code.trim().length !== 6) {
      toast.error("Enter the 6-digit code");
      return;
    }
    setVerifying(true);
    try {
      await verifyMfa(mfa.ticket, code.trim());
      toast.success("Verified. Welcome back!");
      navigate("/driver/dashboard", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AuthShell
      title={mfa ? "Verify your identity" : "Driver login"}
      subtitle={mfa ? "Enter the 6-digit verification code to continue." : "Sign in to join your terminal queue and track your position."}
      sideTitle="Your queue, always visible."
      sideText="Log in to see your live queue position, waiting time, notifications, and departure records."
      bullets={[
        "Real-time position updates while you wait",
        "Secure account with optional multi-factor authentication",
        "Complete records of all your departures",
      ]}
      footer={
        <>
          New to Yellow-Yellow? <Link to="/login" state={{}} className="hidden" />{" "}
          <Link to="/register" className="link">Create an account</Link>
        </>
      }
    >
      {mfa ? (
        <form onSubmit={submitCode} className="space-y-4">
          <div className="rounded-xl border border-brand/20 bg-brand-50 p-4 text-sm text-brand-dark">
            <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4" /> Multi-factor authentication</p>
            <p className="mt-1 text-brand-dark/80">
              A verification code was sent to your account. It expires in 10 minutes.
            </p>
            {mfa.devCode && (
              <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-sm">
                Development code: <span className="font-bold tracking-widest">{mfa.devCode}</span>
              </p>
            )}
          </div>
          <Input
            label="Verification code"
            icon={Smartphone}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder="000000"
            className="text-center text-lg tracking-[0.4em]"
          />
          <Button type="submit" loading={verifying} className="w-full">
            <ShieldCheck className="h-4 w-4" /> Verify and sign in
          </Button>
          <button type="button" onClick={() => setMfa(null)} className="w-full text-sm text-muted hover:text-ink">
            Back to login
          </button>
        </form>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input
            id="identifier"
            label="Email or phone number"
            icon={Mail}
            value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })}
            placeholder="you@example.com or 0240000000"
            autoComplete="username"
          />
          <div>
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
            <div className="mt-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-line text-brand focus:ring-brand" />
                Remember me
              </label>
              <Link to="/forgot-password" className="text-sm font-medium text-brand hover:underline">
                Forgot password?
              </Link>
            </div>
          </div>
          <Button type="submit" loading={loading} className="w-full">
            <LogIn className="h-4 w-4" /> Sign in
          </Button>
          <Link to="/admin/login" className="flex items-center justify-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-muted hover:bg-gray-50">
            <KeyRound className="h-4 w-4" /> Administrator login
          </Link>
          <div className="rounded-xl border border-line bg-canvas p-3 text-xs text-muted">
            <p className="font-semibold text-ink">Demo driver account</p>
            <p className="mt-1">Email: kwame@example.com · Password: Driver@123</p>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
