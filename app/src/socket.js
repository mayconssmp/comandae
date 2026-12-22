import { io } from "socket.io-client";
import { lerSessao } from "./api";

let socket = null;

export function conectarSocket() {
  const sessao = lerSessao();

  if (!sessao?.token) {
    return null;
  }

  if (socket) {
    if (!socket.connected) {
      socket.auth = { token: sessao.token };
      socket.connect();
    }

    return socket;
  }

  socket = io({
    autoConnect: false,
    auth: {
      token: sessao.token,
    },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.connect();

  return socket;
}

export function desconectarSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function obterSocket() {
  return socket;
}
