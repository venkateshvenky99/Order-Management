
import { io } from "socket.io-client";
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

let socket: any = null;

export function getSocket() {
  if (!socket) {
    socket = io(API_BASE, { transports: ["websocket"] });
  }
  return socket;
}
