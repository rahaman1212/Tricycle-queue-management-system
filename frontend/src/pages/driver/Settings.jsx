import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { BadgeCheck, KeyRound, Lock, Mail, Phone, Save, ShieldCheck, Smartphone, User } from "lucide-react";
import { Button, Card, Input, Modal, PageHeader, StatusBadge } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";

export default function DriverSettings() {
  const { user, driver, updateSession } = useAuth();
  const [profile, setProfile] = useState({ fullName: "", phoneNumber: "", email: "" });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);
  const [mfa, setMfa] = useState({ enabled: false, method: "EMAIL" });
  const [mfaOpen, setMfaOpen] = useState(false);
  const [mfaPassword, setMfaPassword] = useState("");
  const [savingMfa, setSavingMfa] = useState(false);

  useEffect(() => {
    api
      .get("/account/settings")
      .then(({ data }) => {
        setProfile({
          fullName: data.user?.fullName || "",
          phoneNumber: data.user?.phoneNumber || "",
          email: data.user?.email || "",
        });
        if (data.mfa) setMfa(data.mfa);
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    const next = {};
    if (!profile.fullName.trim()) next.fullName = "Full name is required";
    if (!profile.phoneNumber.trim()) next.phoneNumber = "Phone number is required";
    if (!profile.email.trim()) next.email = "Email is required";
    setProfileErrors(next);
    if (Object.keys(next).length) return;
    setSavingProfile(true);
    try {
      const { data } = await api.put("/drivers/profile", profile);
      updateSession(data);
      toast.success(data.message);
    } catch (err) {
      const fieldErrors = {};
      (err.response?.data?.errors || []).forEach((fe) => (fieldErrors[fe.field] = fe.message));
      setProfileErrors(fieldErrors);
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    const next = {};
    if (!password.currentPassword) next.currentPassword = "Current password is required";
    if (password.newPassword.length < 8) next.newPassword = "At least 8 characters required";
    if (password.newPassword !== password.confirmPassword) next.confirmPassword = "Passwords do not match";
    setPasswordErrors(next);
    if (Object.keys(next).length) return;
    setSavingPassword(true);
    try {
      const { data } = await api.put("/account/password", password);
      toast.success(data.message);
      setPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      const fieldErrors = {};
      (err.response?.data?.errors || []).forEach((fe) => (fieldErrors[fe.field] = fe.message));
      setPasswordErrors(fieldErrors);
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const toggleMfa = async () => {
    if (!mfaPassword) return toast.error("Enter your password to change MFA settings");
    setSavingMfa(true);
    try {
      const { data } = await api.put("/account/mfa", { enabled: !mfa.enabled, password: mfaPassword });
      setMfa(data.mfa);
      setMfaPassword("");
      setMfaOpen(false);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingMfa(false);
    }
  };

  return (
    <div>
      <PageHeader title="Account settings" subtitle="Manage your profile, password, identity, and account security." />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-brand" />
            <h3 className="text-base font-semibold text-ink">Profile information</h3>
          </div>
          <form onSubmit={saveProfile} className="mt-4 space-y-4">
            <Input label="Full name" icon={User} value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} error={profileErrors.fullName} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Phone number" icon={Phone} value={profile.phoneNumber} onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })} error={profileErrors.phoneNumber} />
              <Input label="Email address" type="email" icon={Mail} value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} error={profileErrors.email} />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}><Save className="h-4 w-4" /> Save profile</Button>
            </div>
          </form>
        </Card>

        <Card className="card-pad">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 text-brand" />
            <h3 className="text-base font-semibold text-ink">Driver identity</h3>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <Row label="Driver ID" value={driver?.driverIdNumber} />
            <Row label="Vehicle number" value={driver?.vehicleNumber} />
            <Row label="Registration" value={driver?.vehicleRegistrationNumber} />
            <Row label="Colour" value={driver?.vehicleColour} />
            <Row label="Status" value={<StatusBadge status={driver?.identityVerified ? "ACTIVE" : "WAITING"}>{driver?.identityVerified ? "Verified" : "Pending"}</StatusBadge>} />
          </div>
          <Link to="/driver/identity" className="btn-secondary mt-4 w-full">Manage identity</Link>
          <p className="mt-2 text-xs text-muted">Sensitive identity changes require re-confirmation.</p>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="card-pad">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-brand" />
            <h3 className="text-base font-semibold text-ink">Reset password</h3>
          </div>
          <form onSubmit={resetPassword} className="mt-4 space-y-4">
            <Input label="Current password" type="password" icon={Lock} value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} error={passwordErrors.currentPassword} autoComplete="current-password" />
            <Input label="New password" type="password" icon={Lock} value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} error={passwordErrors.newPassword} autoComplete="new-password" />
            <Input label="Confirm new password" type="password" icon={Lock} value={password.confirmPassword} onChange={(e) => setPassword({ ...password, confirmPassword: e.target.value })} error={passwordErrors.confirmPassword} autoComplete="new-password" />
            <Button type="submit" loading={savingPassword} className="w-full"><KeyRound className="h-4 w-4" /> Reset password</Button>
          </form>
        </Card>

        <Card className="card-pad">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand" />
              <h3 className="text-base font-semibold text-ink">Multi-factor authentication</h3>
            </div>
            <StatusBadge status={mfa.enabled ? "ACTIVE" : "CANCELLED"}>{mfa.enabled ? "Enabled" : "Disabled"}</StatusBadge>
          </div>
          <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink"><Smartphone className="h-4 w-4 text-brand" /> {mfa.method === "EMAIL" ? "Email verification" : mfa.method}</p>
            <p className="mt-1 text-sm text-muted">
              When enabled, a 6-digit verification code is required during login. In this development build the code is
              delivered to your in-app notifications and shown on the verification screen.
            </p>
          </div>
          <Button variant={mfa.enabled ? "danger" : "primary"} className="mt-4 w-full" onClick={() => setMfaOpen(true)}>
            <ShieldCheck className="h-4 w-4" /> {mfa.enabled ? "Disable MFA" : "Enable MFA"}
          </Button>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-line pt-6 text-xs text-muted">
        <Link to="/" className="hover:text-brand">About</Link>
        <Link to="/" className="hover:text-brand">Contact</Link>
        <Link to="/legal" className="hover:text-brand">Privacy Policy</Link>
        <Link to="/legal" className="hover:text-brand">Terms &amp; Conditions</Link>
        <span>© {new Date().getFullYear()} Yellow-Yellow Queue System</span>
      </div>

      <Modal
        open={mfaOpen}
        onClose={() => setMfaOpen(false)}
        title={mfa.enabled ? "Disable multi-factor authentication" : "Enable multi-factor authentication"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setMfaOpen(false)}>Cancel</Button>
            <Button loading={savingMfa} onClick={toggleMfa}>{mfa.enabled ? "Disable MFA" : "Enable MFA"}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-muted">Confirm your password to {mfa.enabled ? "disable" : "enable"} multi-factor authentication.</p>
          <Input label="Account password" type="password" icon={Lock} value={mfaPassword} onChange={(e) => setMfaPassword(e.target.value)} autoFocus />
        </div>
      </Modal>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value || "Not set"}</span>
    </div>
  );
}
