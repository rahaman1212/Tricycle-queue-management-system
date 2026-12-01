import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CalendarDays, Clock, Download, Send, Timer, TrendingUp, Users } from "lucide-react";
import { Button, Card, Input, Loading, PageHeader, StatCard } from "../../components/ui";
import api, { getErrorMessage } from "../../services/api";
import { duration, todayInput } from "../../utils/format";
import { exportReport } from "../../services/exportReport";

const COLORS = ["#16834A", "#F4C542", "#3B82F6", "#8B5CF6", "#EF4444", "#0EA5E9"];

const tabs = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "custom", label: "Custom range" },
];

export default function AdminAnalysis() {
  const [tab, setTab] = useState("weekly");
  const [date, setDate] = useState(todayInput());
  const [from, setFrom] = useState(() => new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(todayInput());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    let url = "";
    if (tab === "daily") url = `/admin/analysis/daily?date=${date}`;
    else if (tab === "weekly") url = `/admin/analysis/weekly?date=${date}`;
    else if (tab === "monthly") url = `/admin/analysis/monthly?date=${date}`;
    else url = `/admin/analysis/range?from=${from}&to=${to}`;
    api
      .get(url)
      .then(({ data }) => active && setData(data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [tab, date, from, to]);

  const series = useMemo(
    () => (data?.series || []).map((s) => ({ ...s, label: s.date?.slice(5) })),
    [data]
  );

  const doExport = async () => {
    setExporting(true);
    try {
      await exportReport("departures");
      toast.success("Departure report exported");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const peakLabel =
    data?.totals?.peakHour != null ? `${String(data.totals.peakHour).padStart(2, "0")}:00 – ${String(data.totals.peakHour + 1).padStart(2, "0")}:00` : "—";

  return (
    <div>
      <PageHeader
        title="Data analysis & reports"
        subtitle="Real statistics computed from your queue and departure records."
        actions={
          <Button variant="secondary" loading={exporting} onClick={doExport}>
            <Download className="h-4 w-4" /> Export report
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.key ? "bg-brand text-white" : "bg-white text-muted ring-1 ring-line hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
        <div className="ml-auto flex flex-wrap items-end gap-2">
          {tab === "custom" ? (
            <>
              <Input type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} className="!py-2" />
              <Input type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} className="!py-2" />
            </>
          ) : (
            <div>
              <label className="label">
                {tab === "daily" ? "Analysis date" : tab === "weekly" ? "Week ending" : "Month ending"}
              </label>
              <input type="date" className="input !py-2" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          )}
        </div>
      </div>

      {loading || !data ? (
        <Loading label="Calculating analytics..." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Queue Entries" value={data.totals.entries} icon={Users} tone="brand" hint="Drivers who joined in range" />
            <StatCard label="Departures" value={data.totals.departures} icon={Send} tone="blue" hint="Completed departures in range" />
            <StatCard label="Unique Drivers" value={data.totals.uniqueDrivers} icon={TrendingUp} tone="purple" hint="Distinct drivers who queued" />
            <StatCard label="Average Waiting Time" value={duration(data.totals.averageWaitingTime)} icon={Timer} tone="yellow" hint="Across departures in range" />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card p-5">
              <p className="text-sm font-medium text-muted">Peak queue period</p>
              <p className="mt-2 text-xl font-bold text-ink">{peakLabel}</p>
              <p className="mt-1 text-xs text-muted">{data.totals.peakHourCount} join(s) in that hour</p>
            </div>
            <div className="card p-5">
              <p className="text-sm font-medium text-muted">Busiest day</p>
              <p className="mt-2 text-xl font-bold text-ink">{data.busiestDay?.date || "—"}</p>
              <p className="mt-1 text-xs text-muted">{data.busiestDay ? `${data.busiestDay.entries} queue entries` : "No activity in range"}</p>
            </div>
            <div className="card p-5">
              <p className="text-sm font-medium text-muted">Currently queued</p>
              <p className="mt-2 text-xl font-bold text-ink">{data.currentlyQueued ?? "—"}</p>
              <p className="mt-1 text-xs text-muted">Live waiting drivers</p>
            </div>
            <div className="card p-5">
              <p className="text-sm font-medium text-muted">Report period</p>
              <p className="mt-2 text-xl font-bold text-ink">{data.from || date}{data.to ? ` → ${data.to}` : ""}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted"><CalendarDays className="h-3.5 w-3.5" /> {data.series.length} day(s) analysed</p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <div className="border-b border-line px-5 py-4">
                <h3 className="text-base font-semibold text-ink">Queue entries vs departures</h3>
                <p className="text-sm text-muted">Daily activity trend for the selected range.</p>
              </div>
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="entries" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16834A" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#16834A" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="deps" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F4C542" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#F4C542" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6B7280" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E5E7EB", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="entries" name="Queue entries" stroke="#16834A" strokeWidth={2} fill="url(#entries)" />
                    <Area type="monotone" dataKey="departures" name="Departures" stroke="#D9A91E" strokeWidth={2} fill="url(#deps)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <div className="border-b border-line px-5 py-4">
                <h3 className="text-base font-semibold text-ink">Terminal share</h3>
                <p className="text-sm text-muted">Queue entries by terminal.</p>
              </div>
              <div className="h-72 p-4">
                {data.terminalStats.some((t) => t.entries > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.terminalStats.filter((t) => t.entries > 0)}
                        dataKey="entries"
                        nameKey="stationName"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={2}
                      >
                        {data.terminalStats.filter((t) => t.entries > 0).map((t, i) => (
                          <Cell key={t.id} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E5E7EB", fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-muted">No terminal activity in range.</div>
                )}
              </div>
            </Card>
          </div>

          <Card className="mt-5">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Terminal performance</h3>
                <p className="text-sm text-muted">Queue entries and departures per terminal.</p>
              </div>
              <BarChart3 className="h-5 w-5 text-brand" />
            </div>
            <div className="h-72 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.terminalStats} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="stationName" tick={{ fontSize: 11, fill: "#6B7280" }} interval={0} tickFormatter={(v) => v.split(" ")[0]} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E5E7EB", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="entries" name="Queue entries" fill="#16834A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="departures" name="Departures" fill="#F4C542" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="mt-5">
            <div className="flex items-center gap-2 border-b border-line px-5 py-4">
              <Clock className="h-4 w-4 text-brand" />
              <h3 className="text-base font-semibold text-ink">Daily breakdown</h3>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Date</th><th>Queue Entries</th><th>Departures</th><th>Unique Drivers</th><th>Activity</th></tr>
                </thead>
                <tbody>
                  {series.length ? (
                    series.map((s) => (
                      <tr key={s.date}>
                        <td className="font-medium">{s.date}</td>
                        <td>{s.entries}</td>
                        <td>{s.departures}</td>
                        <td>{s.drivers}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-100">
                              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (s.entries / Math.max(1, Math.max(...series.map((x) => x.entries)))) * 100)}%` }} />
                            </div>
                            <span className="text-xs text-muted">{s.entries}</span>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={5} className="py-8 text-center text-muted">No activity in this range.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
