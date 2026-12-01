import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Download, Eye, Eraser, Search, UserRound, Users } from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Loading,
  Modal,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";
import { formatDate, formatDateTime } from "../../utils/format";
import { exportReport } from "../../services/exportReport";

function statusOf(d) {
  if (d.activePosition != null) return "WAITING";
  if (d.latestStatus === "DEPARTED") return "DEPARTED";
  if (d.latestStatus === "CANCELLED") return "CANCELLED";
  return "IDLE";
}

export default function AdminDrivers() {
  const { isSuperAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("ALL");
  const [terminalFilter, setTerminalFilter] = useState("ALL");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [page, setPage] = useState(1);
  const [terminals, setTerminals] = useState([]);
  const [data, setData] = useState({ drivers: [], total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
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

  useEffect(() => {
    setPage(1);
  }, [debounced, status, terminalFilter, date, sort]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page, pageSize: "10", sort, dir: "desc" });
    if (debounced) params.set("search", debounced);
    if (status !== "ALL") params.set("status", status);
    if (terminalFilter !== "ALL") params.set("terminalId", terminalFilter);
    if (date) params.set("date", date);
    api
      .get(`/admin/drivers?${params.toString()}`)
      .then(({ data }) => {
        if (active) setData(data);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [debounced, status, terminalFilter, date, sort, page]);

  const clearPage = () => {
    setSearch("");
    setStatus("ALL");
    setTerminalFilter("ALL");
    setDate("");
    setSort("createdAt");
    setPage(1);
    toast.success("Filters cleared. Historical records are untouched.");
  };

  const openDetail = async (id) => {
    setDetail({ loading: true });
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/admin/drivers/${id}`);
      setDetail(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const doExport = async () => {
    setExporting(true);
    try {
      await exportReport("drivers");
      toast.success("Driver records exported");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const activeFilters = useMemo(
    () => [debounced, status !== "ALL", terminalFilter !== "ALL", date].filter(Boolean).length,
    [debounced, status, terminalFilter, date]
  );

  return (
    <div>
      <PageHeader
        title="Driver records"
        subtitle="Search, filter, and review every registered driver. Records are never deleted by clearing this page."
        actions={
          <Button variant="secondary" loading={exporting} onClick={doExport}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="mb-5">
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Search name, driver ID, vehicle, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="WAITING">Waiting in queue</option>
            <option value="DEPARTED">Departed</option>
            <option value="IDLE">Never queued</option>
          </Select>
          {isSuperAdmin ? (
            <Select value={terminalFilter} onChange={(e) => setTerminalFilter(e.target.value)}>
              <option value="ALL">All terminals</option>
              {terminals.map((t) => (
                <option key={t.id} value={t.id}>{t.stationName}</option>
              ))}
            </Select>
          ) : (
            <Select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="createdAt">Newest first</option>
              <option value="name">Name A–Z</option>
              <option value="driverId">Driver ID</option>
              <option value="lastQueued">Last queued</option>
            </Select>
          )}
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
          <p className="text-xs text-muted">
            {activeFilters ? `${activeFilters} filter(s) active` : "Showing all drivers"} · {data.total} record(s)
          </p>
          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <Select value={sort} onChange={(e) => setSort(e.target.value)} className="!w-auto text-xs">
                <option value="createdAt">Newest first</option>
                <option value="name">Name A–Z</option>
                <option value="driverId">Driver ID</option>
                <option value="lastQueued">Last queued</option>
              </Select>
            )}
            <Button variant="ghost" onClick={clearPage}><Eraser className="h-4 w-4" /> Clear page</Button>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <Loading label="Loading driver records..." />
        ) : data.drivers.length ? (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Driver ID</th>
                    <th>Driver Name</th>
                    <th>Phone</th>
                    <th>Vehicle Reg.</th>
                    <th>Vehicle No.</th>
                    <th>Colour</th>
                    <th>Terminal</th>
                    <th>Last Queued</th>
                    <th>Queue / Depart</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.drivers.map((d) => (
                    <tr key={d.id}>
                      <td className="font-semibold text-brand-dark">{d.driverIdNumber}</td>
                      <td className="font-medium">{d.fullName}</td>
                      <td className="text-muted">{d.phoneNumber}</td>
                      <td>{d.vehicleRegistrationNumber || "—"}</td>
                      <td>{d.vehicleNumber || "—"}</td>
                      <td>{d.vehicleColour || "—"}</td>
                      <td className="text-xs">{d.stationName || "—"}</td>
                      <td className="text-xs">{d.lastQueuedDate ? formatDate(d.lastQueuedDate) : "—"}</td>
                      <td className="text-xs">{d.totalQueued} / {d.totalDepartures}</td>
                      <td><StatusBadge status={statusOf(d)} /></td>
                      <td className="text-right">
                        <button onClick={() => openDetail(d.id)} className="btn-ghost px-2 py-1" title="View driver">
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={Users}
            title="No drivers found"
            description="Try adjusting your search or filters. Clearing this page never deletes historical records."
          />
        )}
      </Card>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Driver record" wide>
        {detailLoading || detail?.loading ? (
          <Loading label="Loading driver details..." />
        ) : detail?.driver ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand"><UserRound className="h-6 w-6" /></span>
              <div>
                <p className="text-lg font-bold text-ink">{detail.driver.fullName}</p>
                <p className="text-sm text-muted">{detail.driver.driverIdNumber} · {detail.driver.phoneNumber}</p>
                <p className="text-sm text-muted">{detail.driver.stationName || "No terminal"}</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Info label="Email" value={detail.driver.email} />
              <Info label="Vehicle number" value={detail.driver.vehicleNumber} />
              <Info label="Registration" value={detail.driver.vehicleRegistrationNumber} />
              <Info label="Colour / type" value={`${detail.driver.vehicleColour || "—"} / ${detail.driver.vehicleType || "—"}`} />
              <Info label="Identity verified" value={detail.driver.identityVerified ? "Yes" : "No"} />
              <Info label="Registered" value={formatDate(detail.driver.createdAt)} />
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold text-ink">Queue history ({detail.queueEntries.length})</h4>
              <div className="max-h-52 overflow-y-auto rounded-xl border border-line">
                <table className="table">
                  <thead><tr><th>Queue #</th><th>Position</th><th>Terminal</th><th>Queued</th><th>Status</th></tr></thead>
                  <tbody>
                    {detail.queueEntries.map((q) => (
                      <tr key={q.id}>
                        <td>{q.queueNumber}</td>
                        <td>#{q.queuePosition}</td>
                        <td className="text-xs">{q.stationName}</td>
                        <td className="text-xs">{formatDateTime(q.dateQueued)}</td>
                        <td><StatusBadge status={q.status} /></td>
                      </tr>
                    ))}
                    {!detail.queueEntries.length && <tr><td colSpan={5} className="text-center text-muted">No queue history</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold text-ink">Departures ({detail.departures.length})</h4>
              <div className="max-h-52 overflow-y-auto rounded-xl border border-line">
                <table className="table">
                  <thead><tr><th>Departure</th><th>Waiting</th><th>Destination</th><th>Terminal</th></tr></thead>
                  <tbody>
                    {detail.departures.map((dep) => (
                      <tr key={dep.id}>
                        <td className="text-xs">{formatDateTime(dep.departureDate)}</td>
                        <td>{dep.waitingDuration} min</td>
                        <td>{dep.destination || "—"}</td>
                        <td className="text-xs">{dep.stationName}</td>
                      </tr>
                    ))}
                    {!detail.departures.length && <tr><td colSpan={4} className="text-center text-muted">No departures</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-canvas px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink">{value || "—"}</p>
    </div>
  );
}
