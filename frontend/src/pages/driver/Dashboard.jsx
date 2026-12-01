import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  CalendarDays,
  Car,
  Clock,
  Hash,
  ListOrdered,
  MapPin,
  Send,
  Settings,
  Timer,
  Users,
} from "lucide-react";
import { Card, Loading, PageHeader, StatCard, StatusBadge } from "../../components/ui";
import api, { getErrorMessage } from "../../services/api";
import { duration, formatDate, formatDateTime } from "../../utils/format";
import useRealtime from "../../hooks/useRealtime";
import useNow from "../../hooks/useNow";

export default function DriverDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const now = useNow(15000);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/drivers/dashboard");
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useRealtime(load);

  if (loading) return <Loading label="Loading your dashboard..." />;
  if (!data) return null;

  const { driver, terminal, user, stats, currentQueue, ahead } = data;
  const verified = driver?.identityVerified;
  const liveWait = currentQueue ? Math.max(0, Math.round((now - new Date(currentQueue.dateQueued).getTime()) / 60000)) : null;

  const actions = [
    { to: "/driver/queue", label: "Queue", icon: ListOrdered, text: "Join or view your terminal queue" },
    { to: "/driver/departures", label: "Depart", icon: Send, text: "Confirm your departure and view history" },
    { to: "/driver/settings", label: "Account Settings", icon: Settings, text: "Profile, password, and security" },
    { to: "/driver/queue", label: "Queued Drivers", icon: Users, text: "See drivers waiting ahead of you" },
    { to: "/driver/departures", label: "Departed Drivers", icon: CalendarDays, text: "Review your past departures" },
    { to: "/driver/notifications", label: "Notifications", icon: Bell, text: "Queue and account updates" },
  ];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.fullName?.split(" ")[0] || "Driver"}`}
        subtitle="Here is your live terminal overview and queue status."
        actions={
          <Link to="/driver/queue" className="btn-primary">
            <ListOrdered className="h-4 w-4" /> Go to Queue
          </Link>
        }
      />

      {!verified && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-800">Complete your vehicle identity</p>
              <p className="text-sm text-amber-700">You must confirm your tricycle details before you can join a queue.</p>
            </div>
          </div>
          <Link to="/driver/identity" className="btn-accent shrink-0">Confirm identity</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current Queue Position" value={stats.currentPosition ? `#${stats.currentPosition}` : "—"} icon={Hash} tone="yellow" hint={currentQueue ? `${stats.driversAhead} driver(s) ahead` : "Not currently queued"} />
        <StatCard label="Total Times Queued" value={stats.totalQueued} icon={ListOrdered} tone="brand" hint="All time queue entries" />
        <StatCard label="Total Departures" value={stats.totalDepartures} icon={Send} tone="blue" hint={`Avg wait ${duration(stats.averageWaitMinutes)}`} />
        <StatCard label="Current Queue Status" value={currentQueue ? "In Queue" : "Not Queued"} icon={Clock} tone={currentQueue ? "yellow" : "gray"} hint={currentQueue ? `Waiting ${duration(liveWait)}` : "Join a queue to begin"} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Driver profile</h3>
            <StatusBadge status={verified ? "ACTIVE" : "CANCELLED"}>{verified ? "Verified" : "Identity pending"}</StatusBadge>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Detail icon={BadgeCheck} label="Driver ID number" value={driver?.driverIdNumber} />
            <Detail icon={MapPin} label="Current terminal" value={terminal?.stationName} />
            <Detail icon={Car} label="Yellow-Yellow vehicle number" value={driver?.vehicleNumber} />
            <Detail icon={Car} label="Vehicle registration" value={driver?.vehicleRegistrationNumber} />
            <Detail icon={Car} label="Vehicle colour" value={driver?.vehicleColour} />
            <Detail icon={Car} label="Vehicle type" value={driver?.vehicleType} />
            <Detail icon={Users} label="Phone number" value={user?.phoneNumber} />
            <Detail icon={CalendarDays} label="Email address" value={user?.email} />
          </div>
        </Card>

        <Card>
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Queue information</h3>
          </div>
          {currentQueue ? (
            <div className="space-y-4 p-5">
              <div className="rounded-2xl bg-gradient-to-br from-brand to-brand-dark p-5 text-white">
                <p className="text-xs font-medium text-white/70">Your position</p>
                <p className="mt-1 text-4xl font-extrabold">#{currentQueue.queuePosition}</p>
                <p className="mt-1 text-sm text-white/80">Queue number {currentQueue.queueNumber}</p>
              </div>
              <div className="space-y-3 text-sm">
                <Row label="Date joined" value={formatDate(currentQueue.dateQueued)} />
                <Row label="Time joined" value={currentQueue.timeQueued} />
                <Row label="Waiting duration" value={duration(liveWait)} />
                <Row label="Status" value={<StatusBadge status={currentQueue.status} />} />
                <Row label="Terminal" value={currentQueue.stationName} />
              </div>
              <Link to="/driver/departures" className="btn-primary w-full">
                <Send className="h-4 w-4" /> Record departure
              </Link>
            </div>
          ) : (
            <div className="p-5">
              <div className="rounded-2xl border border-dashed border-line bg-canvas p-5 text-center">
                <ListOrdered className="mx-auto h-8 w-8 text-brand" />
                <p className="mt-3 text-sm font-semibold text-ink">You are not in a queue</p>
                <p className="mt-1 text-xs text-muted">Join your terminal queue to get a position.</p>
                <Link to="/driver/queue" className="btn-primary mt-4 w-full">
                  Join queue
                </Link>
              </div>
              {data.lastQueue && (
                <p className="mt-4 text-xs text-muted">
                  Last activity: {data.lastQueue.status === "DEPARTED" ? "Departed" : data.lastQueue.status} on{" "}
                  {formatDateTime(data.lastQueue.dateQueued)}
                </p>
              )}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Drivers ahead of you</h3>
            <span className="text-xs text-muted">{ahead.length} driver(s)</span>
          </div>
          {ahead.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Position</th>
                    <th>Driver</th>
                    <th>Driver ID</th>
                    <th>Vehicle</th>
                    <th>Waiting</th>
                  </tr>
                </thead>
                <tbody>
                  {ahead.map((d) => (
                    <tr key={d.queuePosition}>
                      <td><span className="badge bg-amber-50 text-amber-700">#{d.queuePosition}</span></td>
                      <td className="font-medium">{d.driverName}</td>
                      <td className="text-muted">{d.driverIdNumber}</td>
                      <td>{d.vehicleNumber}</td>
                      <td>{duration(d.waitingMinutes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted">
              {currentQueue ? "You are first in line. Get ready to depart!" : "Join a queue to see drivers ahead of you."}
            </p>
          )}
        </Card>

        <Card>
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Quick actions</h3>
          </div>
          <div className="grid gap-2 p-4">
            {actions.map((a) => (
              <Link key={a.label + a.text} to={a.to} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 transition hover:border-brand/40 hover:bg-brand-50">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand">
                  <a.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{a.label}</span>
                  <span className="block truncate text-xs text-muted">{a.text}</span>
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="truncate text-sm font-semibold text-ink">{value || "Not set"}</p>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value || "—"}</span>
    </div>
  );
}
