import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { BadgeCheck, Car, IdCard, MapPin, Palette, ShieldCheck, Truck } from "lucide-react";
import { Button, Card, Input, Loading, PageHeader, Select, StatusBadge } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";

export default function DriverIdentity() {
  const { user, driver, terminal, updateSession } = useAuth();
  const navigate = useNavigate();
  const [terminals, setTerminals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    vehicleNumber: driver?.vehicleNumber || "",
    vehicleRegistrationNumber: driver?.vehicleRegistrationNumber || "",
    vehicleColour: driver?.vehicleColour || "Yellow",
    vehicleType: driver?.vehicleType || "Tricycle",
    terminalId: driver?.terminalId || terminal?.id || "",
  });

  useEffect(() => {
    api
      .get("/terminals/summary")
      .then(({ data }) => {
        setTerminals(data.terminals);
        if (!form.terminalId && data.terminals[0]) {
          setForm((f) => ({ ...f, terminalId: data.terminals[0].id }));
        }
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.vehicleNumber.trim()) next.vehicleNumber = "Vehicle number is required";
    if (!form.vehicleRegistrationNumber.trim()) next.vehicleRegistrationNumber = "Registration number is required";
    if (!form.vehicleColour.trim()) next.vehicleColour = "Vehicle colour is required";
    if (!form.terminalId) next.terminalId = "Select a terminal";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const { data } = await api.put("/drivers/identity", form);
      updateSession(data);
      toast.success(data.message);
      navigate("/driver/dashboard");
    } catch (err) {
      const fieldErrors = {};
      (err.response?.data?.errors || []).forEach((fe) => {
        fieldErrors[fe.field] = fe.message;
      });
      setErrors(fieldErrors);
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading identity details..." />;

  return (
    <div>
      <PageHeader
        title="Driver identity & vehicle"
        subtitle="Confirm the tricycle you will use at the terminal. This links your vehicle to your account."
        actions={<StatusBadge status={driver?.identityVerified ? "ACTIVE" : "WAITING"}>{driver?.identityVerified ? "Verified" : "Not verified"}</StatusBadge>}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-1">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand"><BadgeCheck className="h-6 w-6" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{user?.fullName}</p>
              <p className="text-xs text-muted">Driver account</p>
            </div>
          </div>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="text-muted">Driver ID number</span>
              <span className="font-semibold text-ink">{driver?.driverIdNumber}</span>
            </div>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="text-muted">Phone number</span>
              <span className="font-semibold text-ink">{user?.phoneNumber}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Email</span>
              <span className="max-w-[60%] truncate font-semibold text-ink">{user?.email}</span>
            </div>
          </div>
          <div className="mt-5 rounded-xl bg-brand-50 p-3 text-xs text-brand-dark">
            <p className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="h-3.5 w-3.5" /> Secure identity</p>
            <p className="mt-1 text-brand-dark/80">
              Your driver ID is permanent. Vehicle details must match the tricycle you bring to the terminal.
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Vehicle information</h3>
            <p className="text-sm text-muted">All fields are required before joining a queue.</p>
          </div>
          <form onSubmit={submit} className="space-y-4 p-5">
            <Input label="Driver ID number" icon={IdCard} value={driver?.driverIdNumber || ""} disabled hint="This is your permanent driver identifier." />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Yellow-Yellow vehicle number" icon={Truck} value={form.vehicleNumber} onChange={setField("vehicleNumber")} error={errors.vehicleNumber} placeholder="YY-4521" />
              <Input label="Vehicle registration number" icon={Car} value={form.vehicleRegistrationNumber} onChange={setField("vehicleRegistrationNumber")} error={errors.vehicleRegistrationNumber} placeholder="GR-1234-22" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Vehicle colour" icon={Palette} value={form.vehicleColour} onChange={setField("vehicleColour")} error={errors.vehicleColour} placeholder="Yellow" />
              <Select label="Vehicle type" value={form.vehicleType} onChange={setField("vehicleType")}>
                <option value="Tricycle">Tricycle</option>
                <option value="Motorcycle">Motorcycle</option>
                <option value="Taxi">Taxi</option>
                <option value="Minibus">Minibus</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <Select label="Terminal" icon={MapPin} value={form.terminalId} onChange={setField("terminalId")} error={errors.terminalId}>
              <option value="">Select your terminal</option>
              {terminals.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.stationName} — {t.stationLocation}
                </option>
              ))}
            </Select>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => navigate("/driver/dashboard")}>Cancel</Button>
              <Button type="submit" loading={saving}>
                <BadgeCheck className="h-4 w-4" /> {driver?.identityVerified ? "Update identity" : "Confirm identity"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
