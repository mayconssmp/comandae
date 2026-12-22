import { Server } from "socket.io";
import { criarApp } from "./app.js";
import { pool } from "./db.js";
import { hashToken } from "./seguranca.js";

const app = criarApp();

const io = new Server(app.server);

app.decorate("io", io);

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token || typeof token !== "string") {
      return next(new Error("não autenticado"));
    }

    const { rows } = await pool.query(
      `update sessoes s
       set ultimo_acesso = now()
       from usuarios u
       where s.token_hash = $1
         and s.encerrada_em is null
         and s.expira_em > now()
         and u.estabelecimento_id = s.estabelecimento_id
         and u.id = s.usuario_id
         and u.ativo
       returning
         s.id as sessao_id,
         u.id,
         u.estabelecimento_id,
         u.nome,
         u.nivel_acesso`,
      [hashToken(token)],
    );

    if (rows.length === 0) {
      return next(new Error("sessão inválida ou expirada"));
    }

    socket.data.usuario = rows[0];
    next();
  } catch (erro) {
    app.log.error(erro);
    next(new Error("erro ao autenticar conexão"));
  }
});

io.on("connection", (socket) => {
  const usuario = socket.data.usuario;

  socket.join(`estabelecimento:${usuario.estabelecimento_id}`);

  app.log.info(
    `Socket conectado: usuário ${usuario.id}, estabelecimento ${usuario.estabelecimento_id}`,
  );

  socket.on("disconnect", () => {
    app.log.info(`Socket desconectado: usuário ${usuario.id}`);
  });
});

const porta = Number(process.env.PORT) || 3000;

await app.listen({
  port: porta,
  host: process.env.HOST || "0.0.0.0",
});
