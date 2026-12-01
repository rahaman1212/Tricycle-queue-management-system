import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { CheckCheck, Mail, MailOpen, MessageSquare, Phone, RefreshCw, Search } from "lucide-react";
import { Button, Card, EmptyState, Loading, Modal, PageHeader, Select, StatusBadge } from "../../components/ui";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/format";

export default function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/messages");
      setMessages(data.messages || []);
      setUnread(data.unread || 0);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    let list = messages;
    if (status !== "ALL") list = list.filter((m) => m.status === status);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          (m.email || "").toLowerCase().includes(q) ||
          m.phoneNumber.includes(q) ||
          m.message.toLowerCase().includes(q)
      );
    }
    return list;
  }, [messages, status, search]);

  const openMessage = async (message) => {
    setSelected(message);
    if (message.status === "UNREAD") {
      try {
        await api.patch(`/admin/messages/${message.id}/read`);
        setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, status: "READ" } : m)));
        setUnread((u) => Math.max(0, u - 1));
        setSelected({ ...message, status: "READ" });
      } catch (_) {
        /* ignore */
      }
    }
  };

  const toggleStatus = async (message) => {
    const nextStatus = message.status === "READ" ? "UNREAD" : "READ";
    try {
      await api.patch(`/admin/messages/${message.id}/${nextStatus === "READ" ? "read" : "unread"}`);
      setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, status: nextStatus } : m)));
      setUnread((u) => Math.max(0, nextStatus === "READ" ? u - 1 : u + 1));
      if (selected?.id === message.id) setSelected({ ...selected, status: nextStatus });
      toast.success(nextStatus === "READ" ? "Marked as read" : "Marked as unread");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Messages"
        subtitle="Messages submitted through the public contact form."
        actions={
          <Button variant="secondary" onClick={load}><RefreshCw className="h-4 w-4" /> Refresh</Button>
        }
      />

      <Card className="mb-5">
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9" placeholder="Search sender, phone, email, message..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All messages</option>
            <option value="UNREAD">Unread</option>
            <option value="READ">Read</option>
          </Select>
          <div className="flex items-center justify-end">
            <span className="badge bg-brand-50 text-brand-dark ring-1 ring-brand-200">{unread} unread</span>
          </div>
        </div>
      </Card>

      {loading ? (
        <Loading label="Loading messages..." />
      ) : filtered.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((m) => (
            <Card key={m.id} className={`p-5 ${m.status === "UNREAD" ? "border-brand/30" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${m.status === "UNREAD" ? "bg-brand text-white" : "bg-gray-100 text-gray-500"}`}>
                    <MessageSquare className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{m.name}</p>
                    <p className="text-xs text-muted">{formatDateTime(m.createdAt)}</p>
                  </div>
                </div>
                <StatusBadge status={m.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {m.phoneNumber}</span>
                {m.email && <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {m.email}</span>}
              </div>
              <p className="mt-3 line-clamp-3 text-sm text-ink/80">{m.message}</p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <button className="link text-sm" onClick={() => openMessage(m)}>Read message</button>
                <Button variant="ghost" onClick={() => toggleStatus(m)}>
                  {m.status === "READ" ? <><Mail className="h-4 w-4" /> Mark unread</> : <><CheckCheck className="h-4 w-4" /> Mark read</>}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState icon={MessageSquare} title="No messages" description="Contact form submissions from the public site will appear here." />
        </Card>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Message details"
        footer={
          selected && (
            <Button variant="secondary" onClick={() => toggleStatus(selected)}>
              {selected.status === "READ" ? <><Mail className="h-4 w-4" /> Mark unread</> : <><MailOpen className="h-4 w-4" /> Mark read</>}
            </Button>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-base font-semibold text-ink">{selected.name}</p>
                <p className="text-xs text-muted">{formatDateTime(selected.createdAt)}</p>
              </div>
              <StatusBadge status={selected.status} />
            </div>
            <div className="grid gap-2 rounded-xl bg-canvas p-3 text-sm">
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand" /> {selected.phoneNumber}</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand" /> {selected.email || "No email provided"}</p>
            </div>
            <div className="rounded-xl border border-line p-4 text-sm leading-relaxed text-ink/80">{selected.message}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
