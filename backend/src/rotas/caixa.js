import { pool } from "../db.js";
import { exigirAdmin } from "../autenticacao.js";

const erro = (status, mensagem) =>
  Object.assign(new Error(mensagem), { statusCode: status });

const corpoAbrir = {
  type: "object",
  required: ["valor_inicial_centavos"],
  properties: {
    valor_inicial_centavos: { type: "integer", minimum: 0, maximum: 100000000 },
  },
  additionalProperties: false,
};

const corpoMovimento = {
  type: "object",
  required: ["valor_centavos", "motivo"],
  properties: {
    valor_centavos: { type: "integer", minimum: 1, maximum: 100000000 },
    motivo: { type: "string", minLength: 3, maxLength: 140, pattern: "\\S" },
  },
  additionalProperties: false,
};

async function resumo(estabelecimentoId, caixa) {
  const { rows } = await pool.query(
    `select metodo, sum(valor_centavos)::int as total
     from pagamentos
     where estabelecimento_id = $1 and caixa_id = $2 and estornado_em is null
     group by metodo`,
    [estabelecimentoId, caixa.id],
  );
  const por_forma = { PIX: 0, DINHEIRO: 0, DEBITO: 0, CREDITO: 0 };
  for (const r of rows) por_forma[r.metodo] = r.total;
  const total_vendido_centavos = Object.values(por_forma).reduce(
    (a, b) => a + b,
    0,
  );

  const {
    rows: [m],
  } = await pool.query(
    `select coalesce(sum(valor_centavos) filter (where tipo = 'SUPRIMENTO'), 0)::int as suprimentos,
            coalesce(sum(valor_centavos) filter (where tipo = 'SANGRIA'), 0)::int as sangrias
     from movimentos_caixa where estabelecimento_id = $1 and caixa_id = $2`,
    [estabelecimentoId, caixa.id],
  );
  return {
    por_forma,
    total_vendido_centavos,
    suprimentos_centavos: m.suprimentos,
    sangrias_centavos: m.sangrias,
    dinheiro_esperado_centavos:
      caixa.valor_inicial_centavos +
      por_forma.DINHEIRO +
      m.suprimentos -
      m.sangrias,
  };
}

function registrarMovimento(tipo) {
  return async (req, reply) => {
    const u = req.usuario;
    const { valor_centavos, motivo } = req.body;
    const client = await pool.connect();
    try {
      await client.query("begin");
      const {
        rows: [caixa],
      } = await client.query(
        `select id, valor_inicial_centavos from caixas
         where estabelecimento_id = $1 and fechado_em is null for update`,
        [u.estabelecimento_id],
      );
      if (!caixa) throw erro(409, "abra o caixa primeiro");
      if (tipo === "SANGRIA") {
        const r = await resumo(u.estabelecimento_id, caixa);
        if (valor_centavos > r.dinheiro_esperado_centavos) {
          throw erro(409, "a gaveta não tem esse valor em dinheiro");
        }
      }
      const {
        rows: [m],
      } = await client.query(
        `insert into movimentos_caixa
           (estabelecimento_id, caixa_id, tipo, valor_centavos, motivo, registrado_por)
         values ($1, $2, $3, $4, $5, $6)
         returning id, tipo, valor_centavos, motivo, registrado_em`,
        [
          u.estabelecimento_id,
          caixa.id,
          tipo,
          valor_centavos,
          motivo.trim(),
          u.id,
        ],
      );
      await client.query("commit");
      return reply.code(201).send(m);
    } catch (e) {
      await client.query("rollback");
      throw e;
    } finally {
      client.release();
    }
  };
}

export default async function caixaRotas(app) {
  const admin = { preHandler: [app.autenticar, exigirAdmin] };

  app.get("/caixa", { preHandler: app.autenticar }, async (req) => {
    const { estabelecimento_id } = req.usuario;
    const {
      rows: [c],
    } = await pool.query(
      `select id, aberto_em, valor_inicial_centavos from caixas
       where estabelecimento_id = $1 and fechado_em is null`,
      [estabelecimento_id],
    );
    if (!c) return { aberto: false };
    const { rows: movimentos } = await pool.query(
      `select m.id, m.tipo, m.valor_centavos, m.motivo, m.registrado_em, u.nome as registrado_por
       from movimentos_caixa m
       join usuarios u
         on u.estabelecimento_id = m.estabelecimento_id and u.id = m.registrado_por
       where m.estabelecimento_id = $1 and m.caixa_id = $2
       order by m.registrado_em desc, m.id desc`,
      [estabelecimento_id, c.id],
    );
    return {
      aberto: true,
      ...c,
      ...(await resumo(estabelecimento_id, c)),
      movimentos,
    };
  });

  app.post(
    "/caixa/abrir",
    { ...admin, schema: { body: corpoAbrir } },
    async (req, reply) => {
      try {
        const { rows } = await pool.query(
          `insert into caixas (estabelecimento_id, aberto_por, valor_inicial_centavos)
         values ($1, $2, $3) returning id, aberto_em, valor_inicial_centavos`,
          [
            req.usuario.estabelecimento_id,
            req.usuario.id,
            req.body.valor_inicial_centavos,
          ],
        );
        return reply.code(201).send(rows[0]);
      } catch (e) {
        if (e.code === "23505") throw erro(409, "já existe um caixa aberto");
        throw e;
      }
    },
  );

  app.post(
    "/caixa/sangria",
    { ...admin, schema: { body: corpoMovimento } },
    registrarMovimento("SANGRIA"),
  );
  app.post(
    "/caixa/suprimento",
    { ...admin, schema: { body: corpoMovimento } },
    registrarMovimento("SUPRIMENTO"),
  );

  app.post("/caixa/fechar", admin, async (req) => {
    const u = req.usuario;
    const {
      rows: [c],
    } = await pool.query(
      `select id, valor_inicial_centavos from caixas
       where estabelecimento_id = $1 and fechado_em is null`,
      [u.estabelecimento_id],
    );
    if (!c) throw erro(404, "não há caixa aberto");
    const {
      rows: [{ n }],
    } = await pool.query(
      `select count(*)::int as n from comandas
       where estabelecimento_id = $1 and status = 'ABERTA'`,
      [u.estabelecimento_id],
    );
    if (n > 0) throw erro(409, `ainda há ${n} comanda(s) aberta(s)`);
    await pool.query(
      "update caixas set fechado_por = $1, fechado_em = now() where id = $2",
      [u.id, c.id],
    );
    return {
      ...(await resumo(u.estabelecimento_id, c)),
      valor_inicial_centavos: c.valor_inicial_centavos,
    };
  });
}
