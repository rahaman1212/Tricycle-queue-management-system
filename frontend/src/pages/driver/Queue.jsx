import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  CalendarDays,
  Hash,
  ListOrdered,
  LogOut,
  MapPin,
  Send,
  Timer,
} from "lucide-react";
import { Button, Card, EmptyState, Loading, Modal, PageHeader, Select, StatCard, StatusBadge } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";
import { duration, formatDate } from "../../utils/format";
import useRealtime from "../../hooks/useRealtime";
import useNow from "../../hooks/useNow";

export default function DriverQueue() {
  const { driver, terminal, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [entry, setEntry] = useState(null);
  const [queue, setQueue] = useState([]);
  const [terminals, setTerminals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinTerminal, setJoinTerminal] = useState(driver?.terminalId || "");
  const [joining, setJoining] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const now = useNow(15000);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/queue/position");
      setEntry(data.entry);
      if (data.entry?.terminalId) {
        const res = await api.get(`/queue/terminal/${data.entry.terminalId}`);
        setQueue(res.data.queue || []);
      } else {
        setQueue([]);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    api
      .get("/terminals/summary")
      .then(({ data }) => setTerminals(data.terminals))
      .catch(() => {});
  }, [load]);

  useRealtime(load);

  const openJoin = () => {
    if (!driver?.identityVerified) {
      toast.error("Confirm your vehicle identity before joining the queue");
      navigate("/driver/identity");
      return;
    }
    setJoinTerminal(driver?.terminalId || terminal?.id || terminals[0]?.id || "");
    setJoinOpen(true);
  };

  const join = async () => {
    if (!joinTerminal) return toast.error("Select a terminal to join");
    setJoining(true);
    try {
      const { data } = await api.post("/queue/join", { terminalId: joinTerminal });
      toast.success(data.message);
      setJoinOpen(false);
      await refreshMe();
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setJoining(false);
    }
  };

  const cancel = async () => {
    setCancelling(true);
    try {
      const { data } = await api.post("/queue/cancel", { reason: "Cancelled by driver" });
      toast.success(data.message);
      setCancelOpen(false);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Loading label="Loading queue information..." />;

  const liveWait = entry ? Math.max(0, Math.round((now - new Date(entry.dateQueued).getTime()) / 60000)) : 0;

  return (
    <div>
      <PageHeader
        title="Queue management"
        subtitle="Join your terminal queue and follow your live position."
        actions={
          entry ? (
            <div className="flex flex-wrap gap-2">
              <Link to="/driver/departures" className="btn-primary">
                <Send className="h-4 w-4" /> Depart
              </Link>
              <Button variant="secondary" onClick={() => setCancelOpen(true)}>
                <LogOut className="h-4 w-4" /> Leave queue
              </Button>
            </div>
          ) : (
            <Button onClick={openJoin} disabled={!driver?.identityVerified}>
              <ListOrdered className="h-4 w-4" /> Join Queue
            </Button>
          )
        }
      />

      {!driver?.identityVerified && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Identity not verified</p>
            <p className="text-sm text-amber-700">
              Confirm your vehicle identity to unlock queue joining.{" "}
              <Link to="/driver/identity" className="font-semibold underline">Confirm now</Link>
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current Position" value={entry ? `#${entry.queuePosition}` : "—"} icon={Hash} tone="yellow" hint={entry ? "Live terminal position" : "Not in a queue"} />
        <StatCard label="Queue Number" value={entry ? entry.queueNumber : "—"} icon={ListOrdered} tone="brand" hint="Your unique queue ticket" />
        <StatCard label="Waiting Duration" value={entry ? duration(liveWait) : "—"} icon={Timer} tone="blue" hint={entry ? `Since ${entry.timeQueued}` : "Join to start waiting"} />
        <StatCard label="Terminal" value={entry ? entry.stationName?.split(" ")[0] : terminal?.stationName?.split(" ")[0] || "—"} icon={MapPin} tone="purple" hint={entry ? entry.stationLocation : terminal?.stationLocation || "No terminal selected"} />
      </div>

      {entry ? (
        <Card className="mt-6 overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1.1fr_1fr]">
            <div className="bg-gradient-to-br from-brand to-brand-dark p-6 text-white">
              <p className="text-sm text-white/70">You are currently in the queue</p>
              <p className="mt-2 text-5xl font-extrabold">#{entry.queuePosition}</p>
              <p className="mt-1 text-sm text-white/80">{entry.stationName} · {entry.stationLocation}</p>
              <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-white/60">Queue number</p>
                  <p className="mt-1 text-lg font-bold">{entry.queueNumber}</p>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-white/60">Drivers ahead</p>
                  <p className="mt-1 text-lg font-bold">{Math.max(0, entry.queuePosition - 1)}</p>
                </div>
              </div>
            </div>
            <div className="space-y-3 p-6 text-sm">
              <Row label="Date joined" value={formatDate(entry.dateQueued)} icon={CalendarDays} />
              <Row label="Time joined" value={entry.timeQueued} icon={Timer} />
              <Row label="Waiting duration" value={duration(liveWait)} icon={Timer} />
              <Row label="Vehicle" value={`${entry.vehicleNumber} · ${entry.vehicleRegistrationNumber}`} icon={ListOrdered} />
              <Row label="Status" value={<StatusBadge status={entry.status} />} icon={ListOrdered} />
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link to="/driver/departures" className="btn-primary"><Send className="h-4 w-4" /> Depart</Link>
                <Button variant="secondary" onClick={() => setCancelOpen(true)}><LogOut className="h-4 w-4" /> Leave</Button>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="mt-6">
          <EmptyState
            icon={ListOrdered}
            title="You are not in the queue"
            description="Join your terminal queue to receive the next available position. Your position updates automatically."
            action={<Button onClick={openJoin} disabled={!driver?.identityVerified}>Join Queue now</Button>}
          />
        </Card>
      )}

      <Card className="mt-6">
        <div className="flex flex-col gap-1 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-ink">Currently queued drivers</h3>
            <p className="text-sm text-muted">{entry ? entry.stationName : terminal?.stationName || "Select a terminal queue"}</p>
          </div>
          <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">{queue.length} waiting</span>
        </div>
        {queue.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Queue #</th>
                  <th>Driver ID</th>
                  <th>Driver Name</th>
                  <th>Reg. Number</th>
                  <th>Vehicle No.</th>
                  <th>Colour</th>
                  <th>Terminal</th>
                  <th>Date Queued</th>
                  <th>Time</th>
                  <th>Position</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((q) => (
                  <tr key={q.id} className={q.driverId === driver?.id ? "bg-brand-50/70" : ""}>
                    <td className="font-semibold text-brand-dark">{q.queueNumber}</td>
                    <td>{q.driverIdNumber}</td>
                    <td className="font-medium">
                      {q.fullName}
                      {q.driverId === driver?.id && <span className="ml-2 badge bg-brand text-white">You</span>}
                    </td>
                    <td>{q.vehicleRegistrationNumber}</td>
                    <td>{q.vehicleNumber}</td>
                    <td>{q.vehicleColour}</td>
                    <td>{q.stationName}</td>
                    <td>{formatDate(q.dateQueued)}</td>
                    <td>{q.timeQueued}</td>
                    <td><span className="badge bg-amber-50 text-amber-700">#{q.queuePosition}</span></td>
                    <td><StatusBadge status={q.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No drivers waiting" description="This terminal queue is currently empty." icon={ListOrdered} />
        )}
      </Card>

      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Join terminal queue"
        footer={
          <>
            <Button variant="secondary" onClick={() => setJoinOpen(false)}>Cancel</Button>
            <Button loading={joining} onClick={join}><ListOrdered className="h-4 w-4" /> Confirm join</Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Select the terminal you are operating from. You will receive the next available queue number and position.
          </p>
          <Select label="Terminal" value={joinTerminal} onChange={(e) => setJoinTerminal(e.target.value)}>
            <option value="">Select terminal</option>
            {terminals.map((t) => (
              <option key={t.id} value={t.id}>
                {t.stationName} — {t.stationLocation} ({t.waiting} waiting)
              </option>
            ))}
          </Select>
          <div className="rounded-xl bg-canvas p-3 text-xs text-muted">
            You can only hold one active queue entry at a time. Queue positions are calculated separately for each terminal.
          </div>
        </div>
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Leave queue?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>Keep my place</Button>
            <Button variant="danger" loading={cancelling} onClick={cancel}>Leave queue</Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Leaving the queue will cancel your current entry. This action is recorded and you will lose your position.
        </p>
      </Modal>
    </div>
  );
}

function Row({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0">
      <span className="flex items-center gap-2 text-muted"><Icon className="h-4 w-4" /> {label}</span>
      <span className="text-right font-medium text-ink">{value || "—"}</span>
    </div>
  );
}
