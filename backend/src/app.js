import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { pool } from "./db.js";
import { autenticar } from "./autenticacao.js";
import produtosRotas from "./rotas/produtos.js";
import autenticacaoRotas from "./rotas/autenticacao.js";
import comandasRotas from "./rotas/comandas.js";
import cadastrosRotas from "./rotas/cadastro.js";
import caixaRotas from "./rotas/caixa.js";
import pagamentosRotas from "./rotas/pagamentos.js";
import painelRotas from "./rotas/painel.js";
import historicoRotas from "./rotas/historico.js";

const pastaApp = fileURLToPath(new URL("../../app/dist/", import.meta.url));

export function criarApp() {
  const app = Fastify({ logger: true });

  app.setErrorHandler((erro, req, reply) => {
    req.log.error(erro);
    const status =
      erro.statusCode && erro.statusCode < 500 ? erro.statusCode : 500;
    reply.code(status).send({
      erro: status === 500 ? "erro interno" : erro.message,
    });
  });

  app.decorate("autenticar", autenticar);

  app.register(
    async (api) => {
      api.get("/saude", async () => {
        await pool.query("select 1");
        return { status: "ok" };
      });
      api.register(produtosRotas);
      api.register(autenticacaoRotas);
      api.register(comandasRotas);
      api.register(caixaRotas);
      api.register(cadastrosRotas);
      api.register(pagamentosRotas);
      api.register(painelRotas);
      api.register(historicoRotas);
    },
    { prefix: "/api" },
  );

  const temApp = existsSync(pastaApp);
  if (temApp) app.register(fastifyStatic, { root: pastaApp });

  app.setNotFoundHandler((req, reply) => {
    if (temApp && req.method === "GET" && !req.url.startsWith("/api")) {
      return reply.sendFile("index.html");
    }
    reply.code(404).send({ erro: "rota não encontrada" });
  });

  return app;
}
