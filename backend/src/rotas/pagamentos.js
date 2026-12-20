import { pool } from "../db.js";
import { exigirAdmin } from "../autenticacao.js";

const erro = (status, mensagem) =>
  Object.assign(new Error(mensagem), { statusCode: status });

const paramsId = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "integer", minimum: 1 } },
};

const paramsPag = {
  type: "object",
  required: ["id", "pagId"],
  properties: {
    id: { type: "integer", minimum: 1 },
    pagId: { type: "integer", minimum: 1 },
  },
};

const itemPagamento = {
  type: "object",
  required: ["metodo", "valor_centavos"],
  properties: {
    metodo: { type: "string", enum: ["PIX", "DINHEIRO", "DEBITO", "CREDITO"] },
    valor_centavos: { type: "integer", minimum: 1 },
    valor_recebido_centavos: { type: "integer", minimum: 1 },
  },
  additionalProperties: false,
};

const desconto = { type: "integer", minimum: 0 };

const corpoPagar = {
  type: "object",
  required: ["pagamentos"],
  properties: {
    desconto_centavos: desconto,
    pagamentos: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: itemPagamento,
    },
  },
  additionalProperties: false,
};

const corpoFechar = {
  type: "object",
  properties: {
    desconto_centavos: desconto,
    pagamentos: { type: "array", maxItems: 8, items: itemPagamento },
  },
  additionalProperties: false,
};

const corpoEstorno = {
  type: "object",
  required: ["motivo"],
  properties: {
    motivo: { type: "string", minLength: 3, maxLength: 140, pattern: "\\S" },
  },
  additionalProperties: false,
};

async function processar(
  client,
  u,
  comandaId,
  { pagamentos = [], desconto_centavos },
) {
  const {
    rows: [caixa],
  } = await client.query(
    "select id from caixas where estabelecimento_id = $1 and fechado_em is null",
    [u.estabelecimento_id],
  );
  if (!caixa) throw erro(409, "abra o caixa antes de registrar pagamentos");

  const {
    rows: [comanda],
  } = await client.query(
    `select id, desconto_centavos from comandas
     where id = $1 and estabelecimento_id = $2 and status = 'ABERTA' for update`,
    [comandaId, u.estabelecimento_id],
  );
  if (!comanda) throw erro(404, "comanda aberta não encontrada");

  const {
    rows: [t],
  } = await client.query(
    `select count(*)::int as itens,
            coalesce(sum(quantidade * preco_unitario_centavos), 0)::int as subtotal
     from itens_comanda
     where estabelecimento_id = $1 and comanda_id = $2 and status = 'ATIVO'`,
    [u.estabelecimento_id, comanda.id],
  );
  if (t.itens === 0) throw erro(409, "a comanda não tem itens ativos");

  const descontoFinal = desconto_centavos ?? comanda.desconto_centavos;
  if (descontoFinal > t.subtotal)
    throw erro(400, "desconto maior que o subtotal");
  const total = t.subtotal - descontoFinal;

  const {
    rows: [{ pago }],
  } = await client.query(
    `select coalesce(sum(valor_centavos), 0)::int as pago from pagamentos
     where estabelecimento_id = $1 and comanda_id = $2 and estornado_em is null`,
    [u.estabelecimento_id, comanda.id],
  );
  if (pago > total)
    throw erro(409, "o desconto deixaria a conta abaixo do que já foi pago");

  const novo = pagamentos.reduce((a, p) => a + p.valor_centavos, 0);
  if (pago + novo > total) {
    throw erro(
      400,
      `os pagamentos passam do que falta pagar (${total - pago} centavos)`,
    );
  }

  let troco_total = 0;
  for (const p of pagamentos) {
    let recebido = null;
    let troco = 0;
    if (p.metodo === "DINHEIRO") {
      recebido = p.valor_recebido_centavos ?? p.valor_centavos;
      if (recebido < p.valor_centavos)
        throw erro(400, "valor recebido menor que o valor pago");
      troco = recebido - p.valor_centavos;
    } else if (p.valor_recebido_centavos !== undefined) {
      throw erro(400, "valor recebido só se aplica a dinheiro");
    }
    troco_total += troco;
    await client.query(
      `insert into pagamentos
         (estabelecimento_id, comanda_id, caixa_id, metodo, valor_centavos,
          valor_recebido_centavos, troco_centavos, registrado_por)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        u.estabelecimento_id,
        comanda.id,
        caixa.id,
        p.metodo,
        p.valor_centavos,
        recebido,
        troco,
        u.id,
      ],
    );
  }

  if (descontoFinal !== comanda.desconto_centavos) {
    await client.query(
      "update comandas set desconto_centavos = $3 where id = $1 and estabelecimento_id = $2",
      [comanda.id, u.estabelecimento_id, descontoFinal],
    );
  }

  return {
    caixaId: caixa.id,
    comandaId: comanda.id,
    total,
    pago: pago + novo,
    falta: total - pago - novo,
    troco: troco_total,
  };
}

async function transacao(fn) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const resultado = await fn(client);
    await client.query("commit");
    return resultado;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}

export default async function pagamentosRotas(app) {
  const admin = { preHandler: [app.autenticar, exigirAdmin] };

  app.post(
    "/comandas/:id/pagamentos",
    { ...admin, schema: { params: paramsId, body: corpoPagar } },
    async (req) => {
      const r = await transacao((c) =>
        processar(c, req.usuario, req.params.id, req.body),
      );
      return {
        ok: true,
        total_centavos: r.total,
        pago_centavos: r.pago,
        falta_centavos: r.falta,
        troco_centavos: r.troco,
      };
    },
  );

  app.post(
    "/comandas/:id/fechar",
    { ...admin, schema: { params: paramsId, body: corpoFechar } },
    async (req) =>
      transacao(async (c) => {
        const u = req.usuario;
        const r = await processar(c, u, req.params.id, req.body);
        if (r.falta !== 0)
          throw erro(
            400,
            `ainda faltam ${r.falta} centavos para quitar a conta`,
          );
        await c.query(
          `update comandas
           set status = 'FECHADA', total_centavos = $3, caixa_id = $4, fechada_em = now()
           where id = $1 and estabelecimento_id = $2`,
          [r.comandaId, u.estabelecimento_id, r.total, r.caixaId],
        );
        return { ok: true, total_centavos: r.total, troco_centavos: r.troco };
      }),
  );

  app.post(
    "/comandas/:id/pagamentos/:pagId/estornar",
    { ...admin, schema: { params: paramsPag, body: corpoEstorno } },
    async (req) => {
      const u = req.usuario;
      const { rows } = await pool.query(
        `update pagamentos p
         set estornado_em = now(), estornado_por = $4, motivo_estorno = $5
         from comandas c
         where p.id = $2 and p.comanda_id = $1 and p.estabelecimento_id = $3
           and c.estabelecimento_id = p.estabelecimento_id and c.id = p.comanda_id
           and c.status = 'ABERTA' and p.estornado_em is null
         returning p.id`,
        [
          req.params.id,
          req.params.pagId,
          u.estabelecimento_id,
          u.id,
          req.body.motivo.trim(),
        ],
      );
      if (rows.length === 0) {
        throw erro(
          404,
          "pagamento não encontrado, já estornado, ou a comanda já está fechada",
        );
      }
      return { ok: true };
    },
  );
}
