import { useEffect, useRef } from "react";
import { api } from "../services/api";
import { getSocket } from "../services/socket";

export default function useRealtime(onUpdate, events = ["queue:update", "notification"]) {
  const ref = useRef(onUpdate);
  ref.current = onUpdate;
  const key = events.join("|");
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const handler = () => ref.current?.();
    events.forEach((e) => socket.on(e, handler));
    return () => events.forEach((e) => socket.off(e, handler));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    let version = null;
    let stopped = false;
    const poll = async () => {
      try {
        const { data } = await api.get("/realtime/version");
        if (stopped) return;
        if (version !== null && data?.version !== version) ref.current?.();
        version = data?.version ?? null;
      } catch (_) {
        /* polling is a best-effort fallback */
      }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);
}
