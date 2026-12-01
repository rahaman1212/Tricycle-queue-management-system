import { useEffect, useRef } from "react";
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
}
