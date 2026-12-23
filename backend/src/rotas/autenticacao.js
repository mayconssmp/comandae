import { pool } from "../db.js";
import { gerarToken, hashToken, verificarPin } from "../seguranca.js";

const MAX_TENTATIVAS = 5;
const BLOQUEIO_MINUTOS = 5;
const SESSAO_HORAS = 12;

const corpoLogin = {
  type: "object",
  required: ["estabelecimento_id", "usuario_id", "pin"],
  properties: {
    estabelecimento_id: { type: "integer", minimum: 1 },
    usuario_id: { type: "integer", minimum: 1 },
    pin: { type: "string", minLength: 6, maxLength: 72 },
  },
  additionalProperties: false,
};

export default async function autenticacaoRotas(app) {
  app.get("/estabelecimentos/:id/usuarios", async (req, reply) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return reply.code(400).send({ erro: "id inválido" });
    }

    const { rows } = await pool.query(
      `select id, nome from usuarios
       where estabelecimento_id = $1 and ativo and pin_hash is not null
       order by nome`,
      [id],
    );

    return rows;
  });

  app.post("/login", { schema: { body: corpoLogin } }, async (req, reply) => {
    const { estabelecimento_id, usuario_id, pin } = req.body;

    const { rows } = await pool.query(
      `select id, estabelecimento_id, nome, nivel_acesso, pin_hash,
              pin_bloqueado_ate > now() as bloqueado
       from usuarios
       where id = $1 and estabelecimento_id = $2 and ativo`,
      [usuario_id, estabelecimento_id],
    );

    const u = rows[0];

    if (!u || !u.pin_hash) {
      return reply.code(401).send({ erro: "usuário ou senha inválidos" });
    }

    if (u.bloqueado) {
      return reply.code(429).send({
        erro: "usuário bloqueado, tente em alguns minutos",
      });
    }

    if (!(await verificarPin(pin, u.pin_hash))) {
      await pool.query(
        `update usuarios set
           pin_tentativas = case
             when pin_tentativas + 1 >= $2 then 0
             else pin_tentativas + 1
           end,
           pin_bloqueado_ate = case
             when pin_tentativas + 1 >= $2
             then now() + make_interval(mins => $3)
             else pin_bloqueado_ate
           end
         where id = $1`,
        [u.id, MAX_TENTATIVAS, BLOQUEIO_MINUTOS],
      );

      return reply.code(401).send({ erro: "usuário ou senha inválidos" });
    }

    const token = gerarToken();

    await pool.query(
      `update usuarios
       set pin_tentativas = 0, pin_bloqueado_ate = null
       where id = $1`,
      [u.id],
    );

    await pool.query(
      `insert into sessoes
         (estabelecimento_id, usuario_id, token_hash, expira_em)
       values ($1, $2, $3, now() + make_interval(hours => $4))`,
      [u.estabelecimento_id, u.id, hashToken(token), SESSAO_HORAS],
    );

    return {
      token,
      usuario: {
        id: u.id,
        nome: u.nome,
        nivel_acesso: u.nivel_acesso,
      },
    };
  });

  app.get("/eu", { preHandler: app.autenticar }, async (req) => req.usuario);

  app.post("/logout", { preHandler: app.autenticar }, async (req) => {
    await pool.query("update sessoes set encerrada_em = now() where id = $1", [
      req.sessaoId,
    ]);

    return { ok: true };
  });
}
