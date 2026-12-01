import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { IdCard, Lock, Mail, Phone, User, UserPlus } from "lucide-react";
import AuthShell from "../../components/AuthShell";
import { Button, Input } from "../../components/ui";
import api, { getErrorMessage } from "../../services/api";

const initial = {
  fullName: "",
  phoneNumber: "",
  email: "",
  driverIdNumber: "",
  password: "",
  confirmPassword: "",
};

export default function Register() {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.fullName.trim()) next.fullName = "Full name is required";
    if (!form.phoneNumber.trim()) next.phoneNumber = "Phone number is required";
    if (!form.email.trim()) next.email = "Email is required";
    if (!form.driverIdNumber.trim()) next.driverIdNumber = "Driver ID number is required";
    if (form.password.length < 8) next.password = "Password must be at least 8 characters";
    if (form.password !== form.confirmPassword) next.confirmPassword = "Passwords do not match";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", form);
      toast.success(data.message);
      navigate("/login", { state: { identifier: form.email } });
    } catch (err) {
      const fieldErrors = {};
      (err.response?.data?.errors || []).forEach((fe) => {
        fieldErrors[fe.field] = fe.message;
      });
      setErrors(fieldErrors);
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your driver account"
      subtitle="Register once, then join your terminal queue from any device."
      sideTitle="Join thousands of drivers moving smarter."
      sideText="A verified digital identity gives you a fair, transparent place in the terminal queue — with a permanent record of every trip."
      bullets={[
        "Unique driver ID and secure password protection",
        "Real-time queue position and departure tracking",
        "Works on any phone, tablet, or computer",
      ]}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="link">Log in</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Input id="fullName" label="Full name" icon={User} value={form.fullName} onChange={setField("fullName")} error={errors.fullName} placeholder="Kwame Mensah" autoComplete="name" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input id="phoneNumber" label="Phone number" icon={Phone} value={form.phoneNumber} onChange={setField("phoneNumber")} error={errors.phoneNumber} placeholder="024 000 0000" autoComplete="tel" />
          <Input id="driverIdNumber" label="Driver ID number" icon={IdCard} value={form.driverIdNumber} onChange={setField("driverIdNumber")} error={errors.driverIdNumber} placeholder="YY-001" />
        </div>
        <Input id="email" label="Email address" type="email" icon={Mail} value={form.email} onChange={setField("email")} error={errors.email} placeholder="you@example.com" autoComplete="email" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input id="password" label="Password" type="password" icon={Lock} value={form.password} onChange={setField("password")} error={errors.password} placeholder="Min. 8 characters" autoComplete="new-password" />
          <Input id="confirmPassword" label="Confirm password" type="password" icon={Lock} value={form.confirmPassword} onChange={setField("confirmPassword")} error={errors.confirmPassword} placeholder="Repeat password" autoComplete="new-password" />
        </div>
        <p className="text-xs text-muted">Password must contain at least 8 characters, including a letter and a number.</p>
        <Button type="submit" loading={loading} className="w-full">
          <UserPlus className="h-4 w-4" /> Create account
        </Button>
      </form>
    </AuthShell>
  );
}
