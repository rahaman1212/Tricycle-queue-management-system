import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Bus,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Timer,
  Users,
  ListOrdered,
  Send,
  UserPlus,
} from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { Button, Input, Textarea, Modal, Spinner } from "../../components/ui";
import { duration } from "../../utils/format";

const steps = [
  { icon: UserPlus, title: "Register your driver account", text: "Create a secure profile with your driver ID and contact details in a few minutes." },
  { icon: BadgeCheck, title: "Confirm identity and join queue", text: "Verify your tricycle details, choose your terminal, and join the live digital queue." },
  { icon: BellRing, title: "Track position and depart", text: "Watch your position update in real time, then confirm departure when it is your turn." },
];

const features = [
  { icon: ListOrdered, title: "Transparent queue", text: "Every driver sees their exact position, with automatic updates when the queue moves." },
  { icon: Timer, title: "Accurate records", text: "Join times, departures, and waiting durations are captured from real database records." },
  { icon: ShieldCheck, title: "Secure by design", text: "Hashed passwords, role-based access, audit logs, and protected administrator resources." },
];

export default function Home() {
  const [terminals, setTerminals] = useState([]);
  const [loadingTerminals, setLoadingTerminals] = useState(true);
  const [live, setLive] = useState(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [form, setForm] = useState({ name: "", phoneNumber: "", email: "", message: "" });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api
      .get("/terminals/summary")
      .then(({ data }) => setTerminals(data.terminals))
      .catch(() => {})
      .finally(() => setLoadingTerminals(false));
  }, []);

  const openLive = async (terminal) => {
    setLive({ terminal, queue: [], loading: true });
    setLiveLoading(true);
    try {
      const { data } = await api.get(`/terminals/${terminal.id}/queue`);
      setLive({ terminal: data.terminal, queue: data.queue, loading: false });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setLive(null);
    } finally {
      setLiveLoading(false);
    }
  };

  const submitContact = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "Please enter your name";
    if (!form.phoneNumber.trim()) next.phoneNumber = "Please enter your phone number";
    if (!form.message.trim()) next.message = "Please write a message";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSending(true);
    try {
      const { data } = await api.post("/messages", form);
      toast.success(data.message);
      setForm({ name: "", phoneNumber: "", email: "", message: "" });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const totalWaiting = terminals.reduce((sum, t) => sum + (t.waiting || 0), 0);
  const totalDeparted = terminals.reduce((sum, t) => sum + (t.departedToday || 0), 0);

  return (
    <div id="home">
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute left-1/2 top-40 h-72 w-72 -translate-x-1/2 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-3 py-1.5 text-xs font-semibold text-brand-dark shadow-soft">
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
              Live digital terminal operations
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
              Modernizing Transport Terminal <span className="text-brand">Queue Management.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Manage your transport queue digitally, track your position, monitor departures, and enjoy a more
              transparent terminal experience.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Driver Login
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand" /> Real-time queue updates
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand" /> Permanent departure records
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand" /> Multi-terminal support
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-brand/10 to-accent/20 blur-xl" />
            <div className="relative overflow-hidden rounded-3xl border border-line bg-white shadow-card">
              <div className="flex items-center justify-between bg-brand px-5 py-4 text-white">
                <div>
                  <p className="text-xs font-medium text-white/70">Live terminal queue</p>
                  <p className="text-lg font-bold">Yellow-Yellow Network</p>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15">
                  <Bus className="h-5 w-5" />
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b border-line bg-canvas px-4 py-4 text-center">
                <div>
                  <p className="text-xl font-bold text-ink">{loadingTerminals ? "..." : terminals.length}</p>
                  <p className="text-[11px] text-muted">Terminals</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-amber-600">{loadingTerminals ? "..." : totalWaiting}</p>
                  <p className="text-[11px] text-muted">In queue</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-brand">{loadingTerminals ? "..." : totalDeparted}</p>
                  <p className="text-[11px] text-muted">Departed today</p>
                </div>
              </div>
              <div className="space-y-3 p-4">
                {loadingTerminals ? (
                  <div className="flex items-center gap-2 py-6 text-sm text-muted">
                    <Spinner /> Loading terminals...
                  </div>
                ) : terminals.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">No terminals available yet.</p>
                ) : (
                  terminals.slice(0, 3).map((t, i) => (
                    <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-dark">
                          #{i + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">{t.stationName}</p>
                          <p className="truncate text-xs text-muted">{t.stationLocation}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-amber-600">{t.waiting}</p>
                        <p className="text-[10px] text-muted">waiting</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand">About the platform</p>
            <h2 className="section-title mt-2">A fairer way to move people from the terminal.</h2>
            <p className="mt-4 text-muted leading-relaxed">
              Yellow-Yellow terminals have long relied on paper lists, verbal calls, and manual counting. That creates
              confusion, disputes, and lost records. Our digital queue system gives every driver a verified place in
              line and gives terminal administrators accurate, permanent records of every join and departure.
            </p>
            <p className="mt-3 text-muted leading-relaxed">
              Drivers register once, confirm their vehicle identity, and join their terminal queue from any device.
              Administrators monitor live queues, manage departures, and analyse performance — all backed by the same
              secure database.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="rounded-xl border border-line bg-white p-3">
                  <f.icon className="h-5 w-5 text-brand" />
                  <p className="mt-2 text-sm font-semibold text-ink">{f.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Users, label: "Drivers", value: "Registered & verified", tone: "bg-brand-50 text-brand-dark" },
              { icon: ListOrdered, label: "Queue", value: "Position tracking", tone: "bg-amber-50 text-amber-700" },
              { icon: Clock, label: "Waiting time", value: "Measured automatically", tone: "bg-blue-50 text-blue-700" },
              { icon: Send, label: "Departures", value: "Recorded permanently", tone: "bg-purple-50 text-purple-700" },
            ].map((item) => (
              <div key={item.label} className="card card-pad">
                <span className={`grid h-11 w-11 place-items-center rounded-xl ${item.tone}`}>
                  <item.icon className="h-5 w-5" />
                </span>
                <p className="mt-4 text-sm font-semibold text-ink">{item.label}</p>
                <p className="mt-1 text-sm text-muted">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-line bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand">How it works</p>
            <h2 className="section-title mt-2">Three simple steps to join the queue</h2>
            <p className="mt-3 text-muted">From registration to departure, the entire process is digital and transparent.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, i) => (
              <div key={step.title} className="relative card card-pad">
                <span className="absolute right-5 top-5 text-4xl font-extrabold text-brand-100">{i + 1}</span>
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand">
                  <step.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="terminals" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand">Our terminals</p>
            <h2 className="section-title mt-2">Live terminal overview</h2>
          </div>
          <p className="text-sm text-muted">Queue positions are isolated per terminal.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loadingTerminals ? (
            [0, 1, 2].map((i) => <div key={i} className="card h-44 animate-pulse" />)
          ) : (
            terminals.map((t) => (
              <div key={t.id} className="card card-pad flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">{t.waiting} in queue</span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">{t.stationName}</h3>
                <p className="mt-1 text-sm text-muted">{t.stationLocation}</p>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
                  <span className="text-muted">
                    <span className="font-semibold text-brand">{t.departedToday}</span> departed today
                  </span>
                  <button onClick={() => openLive(t)} className="link text-sm">
                    View live queue
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="bg-brand-dark">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-6 px-4 py-12 sm:flex-row sm:px-6">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to join the digital queue?</h2>
            <p className="mt-2 text-white/75">Register in minutes and take control of your terminal experience.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/register" className="btn-accent px-6 py-3 text-base">
              Create account
            </Link>
            <Link to="/login" className="btn bg-white/10 px-6 py-3 text-base text-white hover:bg-white/20">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <section id="contact" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand">Contact us</p>
            <h2 className="section-title mt-2">Talk to the terminal team</h2>
            <p className="mt-3 text-muted">
              Have a question about the queue system, a terminal, or your account? Send us a message and an administrator
              will get back to you.
            </p>
            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand"><Phone className="h-5 w-5" /></span>
                <div>
                  <p className="text-xs text-muted">Support line</p>
                  <p className="text-sm font-semibold text-ink">020 000 0000</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand"><Mail className="h-5 w-5" /></span>
                <div>
                  <p className="text-xs text-muted">Email</p>
                  <p className="text-sm font-semibold text-ink">support@yellowyellow.com</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand"><MapPin className="h-5 w-5" /></span>
                <div>
                  <p className="text-xs text-muted">Head office</p>
                  <p className="text-sm font-semibold text-ink">Kejetia, Kumasi, Ghana</p>
                </div>
              </div>
            </div>
          </div>
          <form onSubmit={submitContact} className="card card-pad">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-brand" />
              <h3 className="text-base font-semibold text-ink">Send a message</h3>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} placeholder="e.g. Kwame Mensah" />
              <Input label="Phone number" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} error={errors.phoneNumber} placeholder="024 000 0000" />
              <div className="sm:col-span-2">
                <Input label="Email (optional)" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
              </div>
              <div className="sm:col-span-2">
                <Textarea label="Message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} error={errors.message} placeholder="How can we help?" />
              </div>
            </div>
            <Button type="submit" loading={sending} className="mt-5 w-full sm:w-auto">
              Send message <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </section>

      <Modal
        open={!!live}
        onClose={() => setLive(null)}
        title={live?.terminal?.stationName || "Live queue"}
        wide
      >
        {liveLoading ? (
          <div className="flex items-center justify-center py-10"><Spinner className="h-7 w-7" /></div>
        ) : live?.queue?.length ? (
          <div>
            <p className="mb-3 flex items-center gap-2 text-sm text-muted">
              <MapPin className="h-4 w-4" /> {live.terminal.stationLocation} · {live.queue.length} driver(s) waiting
            </p>
            <div className="table-wrap rounded-xl border border-line">
              <table className="table">
                <thead>
                  <tr>
                    <th>Position</th>
                    <th>Vehicle</th>
                    <th>Colour</th>
                    <th>Waiting</th>
                  </tr>
                </thead>
                <tbody>
                  {live.queue.map((q) => (
                    <tr key={q.queuePosition}>
                      <td className="font-semibold text-brand-dark">#{q.queuePosition}</td>
                      <td>{q.vehicleNumber}</td>
                      <td>{q.vehicleColour}</td>
                      <td>{duration(q.waitingMinutes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted">For privacy, driver names and personal details are hidden in the public view.</p>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted">This terminal queue is currently empty.</p>
        )}
      </Modal>
    </div>
  );
}
