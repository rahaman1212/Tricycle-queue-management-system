import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Building2, CheckCircle2, KeyRound, ShieldCheck, UserPlus } from "lucide-react";
import { Button, Card, Input, PageHeader, Select } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";

const blank = {
  fullName: "",
  stationName: "",
  stationLocation: "",
  phoneNumber: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function CreateAccount() {
  const { isSuperAdmin, terminal } = useAuth();
  const [mode, setMode] = useState("existing");
  const [terminals, setTerminals] = useState([]);
  const [form, setForm] = useState({ ...blank, stationName: terminal?.stationName || "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (isSuperAdmin) {
      api.get("/admin/terminals").then(({ data }) => setTerminals(data.terminals || [])).catch(() => {});
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!isSuperAdmin && terminal?.stationName) {
      setForm((f) => ({ ...f, stationName: terminal.stationName }));
    }
  }, [isSuperAdmin, terminal]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 3) next.fullName = "Enter the administrator's full name";
    if (!form.stationName.trim()) next.stationName = "Station name is required";
    if (isSuperAdmin && mode === "new" && !form.stationLocation.trim()) next.stationLocation = "Station location is required for a new terminal";
    if (!/^[+]?[\d\s()-]{9,16}$/.test(form.phoneNumber.trim())) next.phoneNumber = "Enter a valid phone number";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email address";
    if (form.password.length < 8) next.password = "Password must be at least 8 characters";
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) next.password = "Password needs a letter and a number";
    if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        stationName: form.stationName.trim(),
        stationLocation: form.stationLocation.trim(),
        phoneNumber: form.phoneNumber.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      };
      const { data } = await api.post("/admin/create-account", payload);
      toast.success(data.message);
      setCreated({ fullName: payload.fullName, email: payload.email, stationName: payload.stationName });
      setForm({ ...blank, stationName: isSuperAdmin ? "" : terminal?.stationName || "" });
      setErrors({});
      setMode("existing");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Create administrator account" subtitle="Register a new terminal administrator with scoped permissions." />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="border-b border-line px-5 py-4">
            <h3 className="flex items-center gap-2 text-base font-semibold text-ink"><UserPlus className="h-4 w-4 text-brand" /> Administrator details</h3>
            <p className="text-sm text-muted">All accounts use secure password hashing and audited access.</p>
          </div>
          <form onSubmit={submit} className="space-y-4 p-5">
            <Input label="Full name" value={form.fullName} onChange={set("fullName")} error={errors.fullName} placeholder="e.g. Ama Mensah" />

            {isSuperAdmin ? (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => { setMode("existing"); setErrors({}); }}
                    className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${mode === "existing" ? "border-brand bg-brand-50 text-brand-dark" : "border-line text-muted hover:border-brand/40"}`}
                  >
                    Existing terminal
                    <span className="mt-0.5 block text-xs font-normal text-muted">Assign to one of {terminals.length} terminals</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode("new"); setForm((f) => ({ ...f, stationName: "" })); setErrors({}); }}
                    className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${mode === "new" ? "border-brand bg-brand-50 text-brand-dark" : "border-line text-muted hover:border-brand/40"}`}
                  >
                    New terminal
                    <span className="mt-0.5 block text-xs font-normal text-muted">Create a brand new station</span>
                  </button>
                </div>
                {mode === "existing" ? (
                  <Select label="Terminal" value={form.stationName} onChange={set("stationName")} error={errors.stationName}>
                    <option value="">Select a terminal</option>
                    {terminals.map((t) => <option key={t.id} value={t.stationName}>{t.stationName} — {t.stationLocation}</option>)}
                  </Select>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input label="Station name" value={form.stationName} onChange={set("stationName")} error={errors.stationName} placeholder="e.g. Tamale Central Terminal" />
                    <Input label="Station location" value={form.stationLocation} onChange={set("stationLocation")} error={errors.stationLocation} placeholder="e.g. Tamale" />
                  </div>
                )}
              </>
            ) : (
              <Input label="Station name" value={form.stationName} onChange={set("stationName")} error={errors.stationName} hint="You can only create administrators for your own terminal." disabled />
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Phone number" value={form.phoneNumber} onChange={set("phoneNumber")} error={errors.phoneNumber} placeholder="024 000 0000" />
              <Input label="Email address" type="email" value={form.email} onChange={set("email")} error={errors.email} placeholder="admin@yellowyellow.com" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Password" type="password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 8 characters with a letter and number." />
              <Input label="Confirm password" type="password" value={form.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => { setForm({ ...blank, stationName: isSuperAdmin ? "" : terminal?.stationName || "" }); setErrors({}); }}>
                Reset form
              </Button>
              <Button type="submit" loading={saving}><UserPlus className="h-4 w-4" /> Create account</Button>
            </div>
          </form>
        </Card>

        <div className="space-y-5">
          {created && (
            <Card className="border-emerald-200 bg-emerald-50/60 p-5">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <p className="font-semibold">Account created</p>
              </div>
              <div className="mt-3 space-y-1 text-sm text-emerald-900">
                <p><span className="text-emerald-700">Name:</span> {created.fullName}</p>
                <p><span className="text-emerald-700">Email:</span> {created.email}</p>
                <p><span className="text-emerald-700">Terminal:</span> {created.stationName}</p>
              </div>
              <p className="mt-3 text-xs text-emerald-700">Share the login credentials securely. The administrator should change the password after first login.</p>
            </Card>
          )}

          <Card className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><ShieldCheck className="h-4 w-4 text-brand" /> Default permissions</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li className="flex items-center gap-2"><KeyRound className="h-3.5 w-3.5 text-brand" /> Manage live queue</li>
              <li className="flex items-center gap-2"><KeyRound className="h-3.5 w-3.5 text-brand" /> Manage departures</li>
              <li className="flex items-center gap-2"><KeyRound className="h-3.5 w-3.5 text-brand" /> View reports & analytics</li>
              <li className="flex items-center gap-2"><KeyRound className="h-3.5 w-3.5 text-brand" /> Manage contact messages</li>
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><Building2 className="h-4 w-4 text-brand" /> Scope</h3>
            <p className="mt-2 text-sm text-muted">
              {isSuperAdmin
                ? "As super administrator you can assign this account to any existing terminal or create a new one."
                : `This account will be limited to ${terminal?.stationName || "your terminal"} only.`}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
