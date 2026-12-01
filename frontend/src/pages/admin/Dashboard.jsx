import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BarChart3,
  CalendarDays,
  Clock,
  ListOrdered,
  MessageSquare,
  Send,
  Timer,
  Users,
} from "lucide-react";
import { Card, Loading, PageHeader, StatCard, StatusBadge } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";
import { duration, formatDate } from "../../utils/format";
import useRealtime from "../../hooks/useRealtime";

export default function AdminDashboard() {
  const { user, terminal, isSuperAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data: res } = await api.get("/admin/dashboard");
      setData(res);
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

  if (loading) return <Loading label="Loading administrator dashboard..." />;
  if (!data) return null;

  const { stats, recentQueue, recentDepartures } = data;
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      <PageHeader
        title={`${terminal?.stationName || "Terminal"} overview`}
        subtitle={`${terminal?.stationLocation || (isSuperAdmin ? "All terminals" : "")} · ${today}`}
        actions={
          <>
            <Link to="/admin/queue" className="btn-secondary"><ListOrdered className="h-4 w-4" /> Queue</Link>
            <Link to="/admin/analysis" className="btn-primary"><BarChart3 className="h-4 w-4" /> Analysed reports</Link>
          </>
        }
      />

      <div className="mb-6 rounded-2xl bg-gradient-to-r from-brand to-brand-dark p-5 text-white sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-white/70">Administrator</p>
            <p className="text-xl font-bold">{user?.fullName}</p>
            <p className="mt-1 text-sm text-white/70">
              {isSuperAdmin ? "System-wide access across all terminals" : `${terminal?.stationName} · ${terminal?.stationLocation}`}
            </p>
          </div>
          <div className="flex gap-4">
            <div className="rounded-xl bg-white/10 px-4 py-2.5">
              <p className="text-xs text-white/60">Unread messages</p>
              <p className="text-lg font-bold">{stats.unreadMessages}</p>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-2.5">
              <p className="text-xs text-white/60">Live queue</p>
              <p className="text-lg font-bold">{stats.currentlyQueued}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Registered Drivers" value={stats.totalRegisteredDrivers} icon={Users} tone="brand" hint="Drivers linked to your terminal scope" />
        <StatCard label="Currently Queued Drivers" value={stats.currentlyQueued} icon={ListOrdered} tone="yellow" hint="Active waiting entries right now" />
        <StatCard label="Total Departed Drivers" value={stats.totalDeparted} icon={Send} tone="blue" hint="Permanent departure records" />
        <StatCard label="Drivers Today" value={stats.totalDriversToday} icon={CalendarDays} tone="purple" hint="Unique drivers who joined today" />
        <StatCard label="Average Waiting Time" value={duration(stats.averageWaitingTime)} icon={Timer} tone="brand" hint="Across recorded departures" />
        <StatCard label="Total Queue Entries" value={stats.totalQueueEntries} icon={Clock} tone="gray" hint="All queue records in scope" />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Live queue</h3>
            <Link to="/admin/queue" className="link text-sm">Manage</Link>
          </div>
          {recentQueue.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Pos</th>
                    <th>Driver</th>
                    <th>Vehicle</th>
                    <th>Terminal</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentQueue.map((q, i) => (
                    <tr key={`${q.queueNumber}-${i}`}>
                      <td><span className="badge bg-amber-50 text-amber-700">#{q.queuePosition}</span></td>
                      <td>
                        <p className="font-medium">{q.fullName}</p>
                        <p className="text-xs text-muted">{q.driverIdNumber}</p>
                      </td>
                      <td>{q.vehicleNumber}</td>
                      <td className="text-xs">{q.stationName}</td>
                      <td className="text-xs">{q.timeQueued}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted">No drivers are currently queued.</p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Recent departures</h3>
            <Link to="/admin/departures" className="link text-sm">View all</Link>
          </div>
          {recentDepartures.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Driver</th>
                    <th>Vehicle</th>
                    <th>Departure</th>
                    <th>Waiting</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentDepartures.map((d, i) => (
                    <tr key={`${d.departureDate}-${i}`}>
                      <td>
                        <p className="font-medium">{d.fullName}</p>
                        <p className="text-xs text-muted">{d.driverIdNumber}</p>
                      </td>
                      <td>{d.vehicleNumber}</td>
                      <td className="text-xs">{formatDate(d.departureDate)} · {d.departureTime}</td>
                      <td>{duration(d.waitingDuration)}</td>
                      <td><StatusBadge status="DEPARTED" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted">No departures recorded yet.</p>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: "/admin/drivers", label: "Driver records", icon: Users },
          { to: "/admin/departures", label: "Departure records", icon: Send },
          { to: "/admin/messages", label: "Messages", icon: MessageSquare },
          { to: "/admin/audit-logs", label: "Audit trail", icon: Clock },
        ].map((a) => (
          <Link key={a.to} to={a.to} className="card flex items-center gap-3 p-4 transition hover:border-brand/40 hover:bg-brand-50">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand"><a.icon className="h-5 w-5" /></span>
            <span className="text-sm font-semibold text-ink">{a.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
