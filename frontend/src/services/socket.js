import { io } from "socket.io-client";
import { SOCKET_BASE_URL } from "./api";

let socket = null;

export function connectSocket(token) {
  if (!token) return null;
  if (import.meta.env.PROD && SOCKET_BASE_URL === "/") return null;
  if (socket && socket.connected) return socket;
  if (socket) socket.disconnect();
  socket = io(SOCKET_BASE_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
  });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
