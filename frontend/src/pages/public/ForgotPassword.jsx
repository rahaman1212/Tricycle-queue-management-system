import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import AuthShell from "../../components/AuthShell";
import { Button, Input } from "../../components/ui";
import api, { getErrorMessage } from "../../services/api";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState("request");
  const [identifier, setIdentifier] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const requestReset = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return toast.error("Enter your email or phone number");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { identifier: identifier.trim() });
      if (data.devResetToken) {
        setResetToken(data.devResetToken);
        setStep("reset");
        toast.success("Reset your password below");
      } else {
        setStep("sent");
        toast.success(data.message);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    if (password !== confirmPassword) return toast.error("Passwords do not match");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", { token: resetToken, password, confirmPassword });
      toast.success(data.message);
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We will help you regain access to your Yellow-Yellow account."
      sideTitle="Locked out? We have you covered."
      sideText="Reset your password securely. In this development environment the reset link is generated instantly so you can complete the process."
      bullets={["Secure reset tokens expire after 15 minutes", "Passwords are hashed before storage", "Your queue history stays intact"]}
      footer={
        <>
          Remembered it? <Link to="/login" className="link">Back to login</Link>
        </>
      }
    >
      {step === "request" && (
        <form onSubmit={requestReset} className="space-y-4">
          <Input label="Email or phone number" icon={Mail} value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="you@example.com or 0240000000" />
          <Button type="submit" loading={loading} className="w-full">
            <KeyRound className="h-4 w-4" /> Request reset
          </Button>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={resetPassword} className="space-y-4">
          <div className="rounded-xl border border-brand/20 bg-brand-50 p-3 text-xs text-brand-dark">
            <p className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="h-3.5 w-3.5" /> Verified reset session</p>
            <p className="mt-1">A secure reset token was generated for this account. Choose a new password below.</p>
          </div>
          <Input label="New password" type="password" icon={Lock} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min. 8 characters" />
          <Input label="Confirm new password" type="password" icon={Lock} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat password" />
          <Button type="submit" loading={loading} className="w-full">
            <KeyRound className="h-4 w-4" /> Update password
          </Button>
          <button type="button" onClick={() => setStep("request")} className="flex w-full items-center justify-center gap-2 text-sm text-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Use another account
          </button>
        </form>
      )}

      {step === "sent" && (
        <div className="rounded-xl border border-line bg-canvas p-5 text-sm text-muted">
          <p className="font-semibold text-ink">Check your inbox</p>
          <p className="mt-1">If an account exists with those details, password reset instructions have been sent.</p>
          <Link to="/login" className="link mt-4 inline-block">Return to login</Link>
        </div>
      )}
    </AuthShell>
  );
}
