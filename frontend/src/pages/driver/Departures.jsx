import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { CheckCircle2, Clock, ListOrdered, MapPin, Send, Timer } from "lucide-react";
import { Button, Card, EmptyState, Input, Loading, Modal, PageHeader, StatCard, StatusBadge } from "../../components/ui";
import api, { getErrorMessage } from "../../services/api";
import { duration, formatDate, formatDateTime } from "../../utils/format";
import useRealtime from "../../hooks/useRealtime";
import useNow from "../../hooks/useNow";

export default function DriverDepartures() {
  const navigate = useNavigate();
  const [entry, setEntry] = useState(null);
  const [departures, setDepartures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [destination, setDestination] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const now = useNow(15000);

  const load = useCallback(async () => {
    try {
      const [currentRes, historyRes] = await Promise.all([
        api.get("/queue/current"),
        api.get("/departures/history"),
      ]);
      setEntry(currentRes.data.entry);
      setDepartures(historyRes.data.departures || []);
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

  const confirmDeparture = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post("/departures", { destination: destination.trim() || null });
      toast.success(data.message);
      setConfirmOpen(false);
      setDestination("");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading label="Loading departures..." />;

  const liveWait = entry ? Math.max(0, Math.round((now - new Date(entry.dateQueued).getTime()) / 60000)) : 0;
  const totalWait = departures.reduce((s, d) => s + (d.waitingDuration || 0), 0);

  return (
    <div>
      <PageHeader
        title="Departure management"
        subtitle="Record your departure from the terminal and review your complete travel history."
        actions={
          entry ? (
            <Button onClick={() => setConfirmOpen(true)}>
              <Send className="h-4 w-4" /> Record Departure
            </Button>
          ) : (
            <Link to="/driver/queue" className="btn-secondary"><ListOrdered className="h-4 w-4" /> Join a queue</Link>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Departures" value={departures.length} icon={CheckCircle2} tone="brand" hint="Permanent records" />
        <StatCard label="Currently In Queue" value={entry ? "Yes" : "No"} icon={ListOrdered} tone={entry ? "yellow" : "gray"} hint={entry ? `Position #${entry.queuePosition}` : "No active queue"} />
        <StatCard label="Active Waiting" value={entry ? duration(liveWait) : "—"} icon={Timer} tone="blue" hint={entry ? `Since ${entry.timeQueued}` : "—"} />
        <StatCard label="Total Waiting Time" value={duration(totalWait)} icon={Clock} tone="purple" hint="Across all departures" />
      </div>

      {entry ? (
        <Card className="mt-6">
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-base font-semibold text-ink">Active queue entry</h3>
            <p className="text-sm text-muted">Confirm your departure when your turn is complete.</p>
          </div>
          <div className="grid gap-5 p-5 md:grid-cols-[1fr_1.2fr]">
            <div className="rounded-2xl bg-gradient-to-br from-brand to-brand-dark p-5 text-white">
              <p className="text-sm text-white/70">Queue position</p>
              <p className="mt-1 text-4xl font-extrabold">#{entry.queuePosition}</p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-white/80"><MapPin className="h-4 w-4" /> {entry.stationName}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-white/60">Queue number</p>
                  <p className="mt-1 font-bold">{entry.queueNumber}</p>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-white/60">Waiting</p>
                  <p className="mt-1 font-bold">{duration(liveWait)}</p>
                </div>
              </div>
            </div>
            <div className="space-y-3 text-sm">
              <Row label="Date joined" value={formatDate(entry.dateQueued)} />
              <Row label="Time joined" value={entry.timeQueued} />
              <Row label="Vehicle" value={`${entry.vehicleNumber} · ${entry.vehicleRegistrationNumber}`} />
              <Row label="Status" value={<StatusBadge status={entry.status} />} />
              <div>
                <label className="label mt-2">Destination / go-to location (optional)</label>
                <Input placeholder="e.g. Asafo Market" value={destination} onChange={(e) => setDestination(e.target.value)} />
              </div>
              <Button className="w-full" onClick={() => setConfirmOpen(true)}>
                <Send className="h-4 w-4" /> Confirm departure
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="mt-6">
          <EmptyState
            icon={ListOrdered}
            title="No active queue entry"
            description="You need an active queue entry before you can record a departure."
            action={<Button onClick={() => navigate("/driver/queue")}>Go to Queue</Button>}
          />
        </Card>
      )}

      <Card className="mt-6">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-ink">Departure history</h3>
            <p className="text-sm text-muted">These records are permanent and cannot be deleted.</p>
          </div>
          <span className="badge bg-brand-50 text-brand-dark ring-1 ring-brand-200">{departures.length} records</span>
        </div>
        {departures.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Queue #</th>
                  <th>Terminal</th>
                  <th>Date Queued</th>
                  <th>Time Queued</th>
                  <th>Departure Date</th>
                  <th>Departure Time</th>
                  <th>Waiting</th>
                  <th>Destination</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {departures.map((d) => (
                  <tr key={d.id}>
                    <td className="font-semibold text-brand-dark">{d.queueNumber}</td>
                    <td>{d.stationName}</td>
                    <td>{formatDate(d.dateQueued)}</td>
                    <td>{d.timeQueued}</td>
                    <td>{formatDate(d.departureDate)}</td>
                    <td>{d.departureTime}</td>
                    <td>{duration(d.waitingDuration)}</td>
                    <td>{d.destination || "—"}</td>
                    <td><StatusBadge status="DEPARTED" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No departures yet" description="Your departure records will appear here after you complete a queue." icon={Send} />
        )}
      </Card>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm departure"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button loading={submitting} onClick={confirmDeparture}><CheckCircle2 className="h-4 w-4" /> Confirm departure</Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-muted">
          <p>This will record your departure, remove you from the active queue, and update the position of remaining drivers.</p>
          <div className="rounded-xl bg-canvas p-3">
            <p className="flex justify-between"><span>Terminal</span><span className="font-semibold text-ink">{entry?.stationName}</span></p>
            <p className="mt-1 flex justify-between"><span>Waiting duration</span><span className="font-semibold text-ink">{duration(liveWait)}</span></p>
            <p className="mt-1 flex justify-between"><span>Destination</span><span className="font-semibold text-ink">{destination || "Not provided"}</span></p>
          </div>
          <p className="text-xs">Departure records are permanent and used for reporting.</p>
        </div>
      </Modal>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value || "—"}</span>
    </div>
  );
}
