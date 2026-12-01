import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Bell, BellRing, CheckCheck, CheckCircle2, Inbox, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, Loading, PageHeader } from "../../components/ui";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/format";
import useRealtime from "../../hooks/useRealtime";

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications?limit=100");
      setItems(data.notifications || []);
      setUnread(data.unread || 0);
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

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnread((u) => Math.max(0, u - 1));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const markAll = async () => {
    try {
      await api.patch("/notifications/read-all");
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setItems((prev) => prev.filter((n) => n.id !== id));
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const filtered = useMemo(() => {
    if (filter === "UNREAD") return items.filter((n) => !n.isRead);
    if (filter === "READ") return items.filter((n) => n.isRead);
    return items;
  }, [items, filter]);

  if (loading) return <Loading label="Loading notifications..." />;

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Queue activity, account security, and terminal announcements."
        actions={
          <Button variant="secondary" onClick={markAll} disabled={!unread}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[
          { key: "ALL", label: `All (${items.length})` },
          { key: "UNREAD", label: `Unread (${unread})` },
          { key: "READ", label: "Read" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              filter === f.key ? "bg-brand text-white" : "bg-white text-muted ring-1 ring-line hover:text-ink"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card>
        {filtered.length ? (
          <ul className="divide-y divide-line">
            {filtered.map((n) => (
              <li key={n.id} className={`flex gap-4 px-5 py-4 ${n.isRead ? "" : "bg-brand-50/40"}`}>
                <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${n.isRead ? "bg-gray-100 text-gray-500" : "bg-brand text-white"}`}>
                  {n.isRead ? <Bell className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">{n.title}</p>
                      <p className="mt-0.5 text-sm text-muted">{n.message}</p>
                    </div>
                    {!n.isRead && <span className="badge bg-brand text-white">New</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                    <span>{formatDateTime(n.createdAt)}</span>
                    {!n.isRead && (
                      <button onClick={() => markRead(n.id)} className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark as read
                      </button>
                    )}
                    <button onClick={() => remove(n.id)} className="inline-flex items-center gap-1 text-red-500 hover:underline">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Inbox}
            title="No notifications"
            description={filter === "UNREAD" ? "You have read all your notifications." : "Queue and account updates will appear here."}
          />
        )}
      </Card>
    </div>
  );
}
