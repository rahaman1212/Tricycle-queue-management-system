import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, Download, Eraser, Search, Send } from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Loading,
  PageHeader,
  Pagination,
  Select,
  StatCard,
  StatusBadge,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../services/api";
import { duration, formatDate } from "../../utils/format";
import { exportReport } from "../../services/exportReport";

export default function AdminDepartures() {
  const { isSuperAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [date, setDate] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [terminalFilter, setTerminalFilter] = useState("ALL");
  const [terminals, setTerminals] = useState([]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ departures: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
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
  }, [debounced, date, from, to, terminalFilter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page, pageSize: "10" });
    if (debounced) params.set("search", debounced);
    if (date) params.set("date", date);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (isSuperAdmin && terminalFilter !== "ALL") params.set("terminalId", terminalFilter);
    api
      .get(`/admin/departures?${params.toString()}`)
      .then(({ data }) => active && setData(data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [debounced, date, from, to, terminalFilter, page, isSuperAdmin]);

  const clearPage = () => {
    setSearch("");
    setDate("");
    setFrom("");
    setTo("");
    setTerminalFilter("ALL");
    setPage(1);
    toast.success("Filters cleared. Departure records remain permanently stored.");
  };

  const doExport = async () => {
    setExporting(true);
    try {
      await exportReport("departures");
      toast.success("Departure records exported");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Departure management"
        subtitle="Permanent record of every driver who has departed. Clearing filters never deletes data."
        actions={
          <Button variant="secondary" loading={exporting} onClick={doExport}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Departure Records" value={data.total} icon={Send} tone="brand" hint="In your terminal scope" />
        <StatCard label="Records On This Page" value={data.departures.length} icon={CalendarDays} tone="blue" hint={`Page ${data.page} of ${data.totalPages}`} />
        <StatCard label="Retention" value="Permanent" icon={Send} tone="yellow" hint="Historical records are protected" />
      </div>

      <Card className="my-5">
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9" placeholder="Search driver, vehicle, destination..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} label="" />
          {isSuperAdmin ? (
            <Select value={terminalFilter} onChange={(e) => setTerminalFilter(e.target.value)}>
              <option value="ALL">All terminals</option>
              {terminals.map((t) => <option key={t.id} value={t.id}>{t.stationName}</option>)}
            </Select>
          ) : (
            <Button variant="ghost" onClick={clearPage}><Eraser className="h-4 w-4" /> Clear page</Button>
          )}
        </div>
        <div className="grid gap-3 border-t border-line px-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input type="date" label="From date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" label="To date" value={to} onChange={(e) => setTo(e.target.value)} />
          {isSuperAdmin && (
            <div className="flex items-end">
              <Button variant="ghost" onClick={clearPage}><Eraser className="h-4 w-4" /> Clear page</Button>
            </div>
          )}
          <div className="flex items-end justify-end">
            <p className="text-xs text-muted">{data.total} record(s) match your filters</p>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <Loading label="Loading departure records..." />
        ) : data.departures.length ? (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Driver ID</th>
                    <th>Driver Name</th>
                    <th>Vehicle No.</th>
                    <th>Vehicle Reg.</th>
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
                  {data.departures.map((d) => (
                    <tr key={d.id}>
                      <td className="font-semibold text-brand-dark">{d.driverIdNumber}</td>
                      <td className="font-medium">{d.fullName}</td>
                      <td>{d.vehicleNumber}</td>
                      <td>{d.vehicleRegistrationNumber}</td>
                      <td className="text-xs">{d.stationName}</td>
                      <td className="text-xs">{formatDate(d.dateQueued)}</td>
                      <td className="text-xs">{d.timeQueued}</td>
                      <td className="text-xs">{formatDate(d.departureDate)}</td>
                      <td className="text-xs">{d.departureTime}</td>
                      <td>{duration(d.waitingDuration)}</td>
                      <td>{d.destination || "—"}</td>
                      <td><StatusBadge status="DEPARTED" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onChange={setPage} />
          </>
        ) : (
          <EmptyState icon={Send} title="No departures found" description="Try adjusting your search or date filters." />
        )}
      </Card>
    </div>
  );
}
