import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight, FileClock, ShieldCheck } from "lucide-react";
import { Card, EmptyState, Loading, PageHeader, Select } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/format";

const titleize = (value) =>
  String(value || "")
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

const actionTone = (action) => {
  const a = String(action || "").toUpperCase();
  if (a.includes("ADJUST") || a.includes("CANCEL") || a.includes("REMOVE")) return "bg-amber-50 text-amber-700 ring-amber-200";
  if (a.includes("DEPART")) return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (a.includes("CREATE")) return "bg-blue-50 text-blue-700 ring-blue-200";
  return "bg-gray-100 text-gray-600 ring-gray-200";
};

export default function AuditLogs() {
  const { isSuperAdmin } = useAuth();
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [terminalFilter, setTerminalFilter] = useState("ALL");
  const [terminals, setTerminals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSuperAdmin) {
      api.get("/admin/terminals").then(({ data }) => setTerminals(data.terminals || [])).catch(() => {});
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    setPage(1);
  }, [terminalFilter, pageSize]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page, pageSize });
    if (isSuperAdmin && terminalFilter !== "ALL") params.set("terminalId", terminalFilter);
    api
      .get(`/admin/audit-logs?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        setLogs(data.logs || []);
        setPageSize(data.pageSize || 20);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page, pageSize, terminalFilter, isSuperAdmin]);

  const hasNext = logs.length >= pageSize;

  return (
    <div>
      <PageHeader
        title="Audit logs"
        subtitle="Immutable trail of administrator actions — queue adjustments, removals, account creation and more."
      />

      <Card className="mb-5">
        <div className="flex flex-wrap items-end justify-between gap-3 p-4">
          <div className="flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="h-4 w-4 text-brand" />
            Every recorded action is permanently stored and cannot be edited.
          </div>
          <div className="flex flex-wrap items-end gap-2">
            {isSuperAdmin && (
              <Select value={terminalFilter} onChange={(e) => setTerminalFilter(e.target.value)} className="max-w-xs">
                <option value="ALL">All terminals</option>
                {terminals.map((t) => <option key={t.id} value={t.id}>{t.stationName}</option>)}
              </Select>
            )}
            <Select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="max-w-[130px]">
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <Loading label="Loading audit trail..." />
        ) : logs.length ? (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date & time</th>
                    <th>Administrator</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Previous</th>
                    <th>New</th>
                    <th>Reason</th>
                    <th>Terminal</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap text-xs">{formatDateTime(log.createdAt)}</td>
                      <td className="font-medium">{log.administratorName}</td>
                      <td>
                        <span className={`badge ring-1 ${actionTone(log.action)}`}>{titleize(log.action)}</span>
                      </td>
                      <td className="text-xs text-muted">{log.entityType || "—"}</td>
                      <td className="text-xs">{log.previousValue ?? "—"}</td>
                      <td className="text-xs">{log.newValue ?? "—"}</td>
                      <td className="max-w-[220px] text-xs text-muted">{log.reason || "—"}</td>
                      <td className="text-xs">{log.stationName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
              <p className="text-xs text-muted">Page {page} · showing {logs.length} record(s)</p>
              <div className="flex items-center gap-1">
                <button className="btn-secondary px-3 py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous
                </button>
                <button className="btn-secondary px-3 py-1.5 text-xs" disabled={!hasNext} onClick={() => setPage((p) => p + 1)}>
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState icon={FileClock} title="No audit activity" description="Administrator actions will be recorded here." />
        )}
      </Card>
    </div>
  );
}
