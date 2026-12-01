import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ArrowUpDown, Download, Eraser, ListOrdered, Search, Timer, Trash2, Users } from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Loading,
  Modal,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
  Textarea,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";
import { duration, formatDate } from "../../utils/format";
import { exportReport } from "../../services/exportReport";
import useRealtime from "../../hooks/useRealtime";

export default function AdminQueue() {
  const { isSuperAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [terminalFilter, setTerminalFilter] = useState("ALL");
  const [terminals, setTerminals] = useState([]);
  const [data, setData] = useState({ queue: [], total: 0, averageWaitMinutes: 0 });
  const [loading, setLoading] = useState(true);
  const [adjust, setAdjust] = useState(null);
  const [cancel, setCancel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    if (isSuperAdmin) {
      api.get("/admin/terminals").then(({ data }) => setTerminals(data.terminals)).catch(() => {});
    }
  }, [isSuperAdmin]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debounced) params.set("search", debounced);
      if (isSuperAdmin && terminalFilter !== "ALL") params.set("terminalId", terminalFilter);
      const { data } = await api.get(`/admin/queue?${params.toString()}`);
      setData(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debounced, terminalFilter, isSuperAdmin]);

  useEffect(() => {
    load();
  }, [load]);
  useRealtime(load);

  const clearPage = () => {
    setSearch("");
    setTerminalFilter("ALL");
    toast.success("Filters cleared. Live queue records are untouched.");
  };

  const doExport = async () => {
    setExporting(true);
    try {
      await exportReport("queue");
      toast.success("Live queue exported");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const submitAdjust = async () => {
    if (!adjust.reason.trim()) return toast.error("Please provide a reason for the adjustment");
    if (!adjust.newPosition || Number(adjust.newPosition) < 1) return toast.error("Enter a valid position");
    setSaving(true);
    try {
      const { data } = await api.post(`/admin/queue/${adjust.entry.id}/adjust`, {
        newPosition: Number(adjust.newPosition),
        reason: adjust.reason.trim(),
      });
      toast.success(data.message);
      setAdjust(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const submitCancel = async () => {
    setSaving(true);
    try {
      const { data } = await api.post(`/admin/queue/${cancel.entry.id}/cancel`, { reason: cancel.reason });
      toast.success(data.message);
      setCancel(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Queue management"
        subtitle="Monitor live queue positions. Manual adjustments are written to the audit log."
        actions={
          <Button variant="secondary" loading={exporting} onClick={doExport}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Drivers Waiting" value={data.total} icon={Users} tone="yellow" hint="Active queue entries in scope" />
        <StatCard label="Average Waiting Time" value={duration(data.averageWaitMinutes)} icon={Timer} tone="brand" hint="Based on current queue entries" />
        <StatCard label="Terminals In Scope" value={isSuperAdmin ? (terminalFilter === "ALL" ? terminals.length : 1) : 1} icon={ListOrdered} tone="blue" hint="Queue positions are per terminal" />
      </div>

      <Card className="my-5">
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9" placeholder="Search driver, driver ID, vehicle..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isSuperAdmin && (
            <Select value={terminalFilter} onChange={(e) => setTerminalFilter(e.target.value)}>
              <option value="ALL">All terminals</option>
              {terminals.map((t) => <option key={t.id} value={t.id}>{t.stationName}</option>)}
            </Select>
          )}
          <Button variant="ghost" onClick={clearPage}><Eraser className="h-4 w-4" /> Clear page</Button>
        </div>
      </Card>

      <Card>
        {loading ? (
          <Loading label="Loading live queue..." />
        ) : data.queue.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Queue #</th>
                  <th>Position</th>
                  <th>Driver</th>
                  <th>Driver ID</th>
                  <th>Phone</th>
                  <th>Vehicle Reg.</th>
                  <th>Vehicle No.</th>
                  <th>Terminal</th>
                  <th>Date Queued</th>
                  <th>Time</th>
                  <th>Waiting</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.queue.map((q) => (
                  <tr key={q.id}>
                    <td className="font-semibold text-brand-dark">{q.queueNumber}</td>
                    <td><span className="badge bg-amber-50 text-amber-700">#{q.queuePosition}</span></td>
                    <td className="font-medium">{q.fullName}</td>
                    <td>{q.driverIdNumber}</td>
                    <td className="text-xs">{q.phoneNumber}</td>
                    <td>{q.vehicleRegistrationNumber}</td>
                    <td>{q.vehicleNumber}</td>
                    <td className="text-xs">{q.stationName}</td>
                    <td className="text-xs">{formatDate(q.dateQueued)}</td>
                    <td className="text-xs">{q.timeQueued}</td>
                    <td>{duration(q.waitingMinutes)}</td>
                    <td><StatusBadge status={q.status} /></td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          className="btn-ghost px-2 py-1"
                          title="Reorder position"
                          onClick={() => setAdjust({ entry: q, newPosition: q.queuePosition, reason: "" })}
                        >
                          <ArrowUpDown className="h-4 w-4" />
                        </button>
                        <button
                          className="btn-ghost px-2 py-1 text-red-500 hover:bg-red-50"
                          title="Remove from queue"
                          onClick={() => setCancel({ entry: q, reason: "Removed by administrator" })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={ListOrdered} title="No drivers in the queue" description="The live queue is empty for the selected filters." />
        )}
      </Card>

      <Modal
        open={!!adjust}
        onClose={() => setAdjust(null)}
        title="Adjust queue position"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdjust(null)}>Cancel</Button>
            <Button loading={saving} onClick={submitAdjust}><ArrowUpDown className="h-4 w-4" /> Save position</Button>
          </>
        }
      >
        {adjust && (
          <div className="space-y-4">
            <div className="rounded-xl bg-canvas p-3 text-sm">
              <p className="flex justify-between"><span className="text-muted">Driver</span><span className="font-semibold text-ink">{adjust.entry.fullName}</span></p>
              <p className="mt-1 flex justify-between"><span className="text-muted">Current position</span><span className="font-semibold text-ink">#{adjust.entry.queuePosition}</span></p>
              <p className="mt-1 flex justify-between"><span className="text-muted">Terminal</span><span className="font-semibold text-ink">{adjust.entry.stationName}</span></p>
            </div>
            <Input
              label="New position"
              type="number"
              min="1"
              value={adjust.newPosition}
              onChange={(e) => setAdjust({ ...adjust, newPosition: e.target.value })}
            />
            <Textarea
              label="Reason for adjustment (required)"
              value={adjust.reason}
              onChange={(e) => setAdjust({ ...adjust, reason: e.target.value })}
              placeholder="e.g. Driver requested correction after terminal dispute"
            />
            <p className="text-xs text-muted">This action is recorded in the audit log with your administrator identity, the previous and new positions, and the reason.</p>
          </div>
        )}
      </Modal>

      <Modal
        open={!!cancel}
        onClose={() => setCancel(null)}
        title="Remove driver from queue"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancel(null)}>Cancel</Button>
            <Button variant="danger" loading={saving} onClick={submitCancel}>Remove from queue</Button>
          </>
        }
      >
        {cancel && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Remove <strong className="text-ink">{cancel.entry.fullName}</strong> (position #{cancel.entry.queuePosition}) from the{" "}
              {cancel.entry.stationName} queue? This cancels the active entry but preserves the historical record.
            </p>
            <Textarea label="Reason" value={cancel.reason} onChange={(e) => setCancel({ ...cancel, reason: e.target.value })} />
          </div>
        )}
      </Modal>
    </div>
  );
}
