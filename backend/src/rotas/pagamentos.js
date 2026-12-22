import { pool } from "../db.js";
import { exigirAdmin } from "../autenticacao.js";
import { registrarAtividade } from "../auditoria.js";

const erro = (status, mensagem) =>
  Object.assign(new Error(mensagem), { statusCode: status });

async function exigirAdminOuVendedor(req, reply) {
  if (!["ADMIN", "VENDEDOR"].includes(req.usuario.nivel_acesso)) {
    return reply.code(403).send({
      erro: "apenas administrador ou vendedor pode realizar venda rápida",
    });
  }
}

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

const corpoVenda = {
  type: "object",
  required: ["itens", "pagamentos"],
  properties: {
    itens: {
      type: "array",
      minItems: 1,
      maxItems: 30,
      items: {
        type: "object",
        required: ["produto_id", "quantidade"],
        properties: {
          produto_id: { type: "integer", minimum: 1 },
          quantidade: { type: "integer", minimum: 1, maximum: 99 },
        },
        additionalProperties: false,
      },
    },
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

function notificarComanda(app, usuario, comandaId, tipo) {
  app.io
    ?.to(`estabelecimento:${usuario.estabelecimento_id}`)
    .emit("comandas:atualizar", {
      tipo,
      comanda_id: Number(comandaId),
    });
}

async function gravarPagamentos(client, u, comandaId, caixaId, pagamentos) {
  let trocoTotal = 0;

  for (const p of pagamentos) {
    let recebido = null;
    let troco = 0;

    if (p.metodo === "DINHEIRO") {
      recebido = p.valor_recebido_centavos ?? p.valor_centavos;

      if (recebido < p.valor_centavos) {
        throw erro(400, "valor recebido menor que o valor pago");
      }

      troco = recebido - p.valor_centavos;
    } else if (p.valor_recebido_centavos !== undefined) {
      throw erro(400, "valor recebido só se aplica a dinheiro");
    }

    trocoTotal += troco;

    const {
      rows: [pagamento],
    } = await client.query(
      `insert into pagamentos
         (estabelecimento_id, comanda_id, caixa_id, metodo, valor_centavos,
          valor_recebido_centavos, troco_centavos, registrado_por)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       returning id`,
      [
        u.estabelecimento_id,
        comandaId,
        caixaId,
        p.metodo,
        p.valor_centavos,
        recebido,
        troco,
        u.id,
      ],
    );

    await registrarAtividade(client, u, {
      acao: "PAGAMENTO_REGISTRADO",
      descricao: `Registrou pagamento de ${p.valor_centavos} centavos via ${p.metodo}`,
      entidade: "PAGAMENTO",
      entidadeId: pagamento.id,
      dados: {
        comanda_id: comandaId,
        metodo: p.metodo,
        valor_centavos: p.valor_centavos,
        valor_recebido_centavos: recebido,
        troco_centavos: troco,
      },
    });
  }

  return trocoTotal;
}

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

  if (descontoFinal > t.subtotal) {
    throw erro(400, "desconto maior que o subtotal");
  }

  const total = t.subtotal - descontoFinal;

  const {
    rows: [{ pago }],
  } = await client.query(
    `select coalesce(sum(valor_centavos), 0)::int as pago from pagamentos
     where estabelecimento_id = $1 and comanda_id = $2 and estornado_em is null`,
    [u.estabelecimento_id, comanda.id],
  );

  if (pago > total) {
    throw erro(409, "o desconto deixaria a conta abaixo do que já foi pago");
  }

  const novo = pagamentos.reduce((a, p) => a + p.valor_centavos, 0);

  if (pago + novo > total) {
    throw erro(
      400,
      `os pagamentos passam do que falta pagar (${total - pago} centavos)`,
    );
  }

  const troco_total = await gravarPagamentos(
    client,
    u,
    comanda.id,
    caixa.id,
    pagamentos,
  );

  if (descontoFinal !== comanda.desconto_centavos) {
    await client.query(
      `update comandas
       set desconto_centavos = $3
       where id = $1 and estabelecimento_id = $2`,
      [comanda.id, u.estabelecimento_id, descontoFinal],
    );

    await registrarAtividade(client, u, {
      acao: "DESCONTO_ALTERADO",
      descricao: `Alterou o desconto da comanda ${comanda.id}`,
      entidade: "COMANDA",
      entidadeId: comanda.id,
      dados: {
        desconto_anterior_centavos: comanda.desconto_centavos,
        desconto_novo_centavos: descontoFinal,
        subtotal_centavos: t.subtotal,
      },
    });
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

export default async function pagamentosRotas(app) {
  const admin = { preHandler: [app.autenticar, exigirAdmin] };

  const adminOuVendedor = {
    preHandler: [app.autenticar, exigirAdminOuVendedor],
  };

  app.post(
    "/venda-rapida",
    { ...adminOuVendedor, schema: { body: corpoVenda } },
    async (req) => {
      const u = req.usuario;
      const { itens, pagamentos, desconto_centavos = 0 } = req.body;

      return transacao(async (c) => {
        const {
          rows: [caixa],
        } = await c.query(
          "select id from caixas where estabelecimento_id = $1 and fechado_em is null",
          [u.estabelecimento_id],
        );

        if (!caixa) throw erro(409, "abra o caixa antes de vender");

        const ids = [...new Set(itens.map((i) => i.produto_id))];

        const { rows: produtos } = await c.query(
          `select id, preco_centavos from produtos
           where estabelecimento_id = $1 and id = any($2::bigint[])
             and ativo and disponivel`,
          [u.estabelecimento_id, ids],
        );

        if (produtos.length !== ids.length) {
          throw erro(404, "produto não encontrado ou indisponível");
        }

        const preco = new Map(
          produtos.map((p) => [Number(p.id), p.preco_centavos]),
        );

        const subtotal = itens.reduce(
          (s, i) => s + i.quantidade * preco.get(i.produto_id),
          0,
        );

        if (desconto_centavos > subtotal) {
          throw erro(400, "desconto maior que o subtotal");
        }

        const total = subtotal - desconto_centavos;
        const soma = pagamentos.reduce((s, p) => s + p.valor_centavos, 0);

        if (soma !== total) {
          throw erro(400, `os pagamentos somam ${soma} e o total é ${total}`);
        }

        const {
          rows: [comanda],
        } = await c.query(
          `insert into comandas
             (estabelecimento_id, identificador, tipo, status, aberta_por,
              caixa_id, desconto_centavos, total_centavos, fechada_em)
           values ($1, 'Venda rápida', 'AVULSO', 'FECHADA', $2, $3, $4, $5, now())
           returning id`,
          [u.estabelecimento_id, u.id, caixa.id, desconto_centavos, total],
        );

        for (const i of itens) {
          await c.query(
            `insert into itens_comanda
               (estabelecimento_id, comanda_id, produto_id, quantidade,
                preco_unitario_centavos, lancado_por)
             values ($1, $2, $3, $4, $5, $6)`,
            [
              u.estabelecimento_id,
              comanda.id,
              i.produto_id,
              i.quantidade,
              preco.get(i.produto_id),
              u.id,
            ],
          );
        }

        const troco = await gravarPagamentos(
          c,
          u,
          comanda.id,
          caixa.id,
          pagamentos,
        );

        await registrarAtividade(c, u, {
          acao: "VENDA_RAPIDA",
          descricao: `Realizou venda rápida no valor de ${total} centavos`,
          entidade: "COMANDA",
          entidadeId: comanda.id,
          dados: {
            tipo: "AVULSO",
            subtotal_centavos: subtotal,
            desconto_centavos,
            total_centavos: total,
            itens: itens.map((i) => ({
              produto_id: i.produto_id,
              quantidade: i.quantidade,
              preco_unitario_centavos: preco.get(i.produto_id),
            })),
            pagamentos: pagamentos.map((p) => ({
              metodo: p.metodo,
              valor_centavos: p.valor_centavos,
            })),
            troco_centavos: troco,
          },
        });

        return {
          ok: true,
          comanda_id: comanda.id,
          total_centavos: total,
          troco_centavos: troco,
        };
      });
    },
  );

  app.post(
    "/comandas/:id/pagamentos",
    { ...admin, schema: { params: paramsId, body: corpoPagar } },
    async (req) => {
      const u = req.usuario;

      const r = await transacao((c) =>
        processar(c, u, req.params.id, req.body),
      );

      notificarComanda(app, u, r.comandaId, "PAGAMENTO");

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
    async (req) => {
      const u = req.usuario;

      const resultado = await transacao(async (c) => {
        const r = await processar(c, u, req.params.id, req.body);

        if (r.falta !== 0) {
          throw erro(
            400,
            `ainda faltam ${r.falta} centavos para quitar a conta`,
          );
        }

        await c.query(
          `update comandas
           set status = 'FECHADA', total_centavos = $3, caixa_id = $4, fechada_em = now()
           where id = $1 and estabelecimento_id = $2`,
          [r.comandaId, u.estabelecimento_id, r.total, r.caixaId],
        );

        await registrarAtividade(c, u, {
          acao: "COMANDA_FECHADA",
          descricao: `Fechou a comanda ${r.comandaId}`,
          entidade: "COMANDA",
          entidadeId: r.comandaId,
          dados: {
            total_centavos: r.total,
            pago_centavos: r.pago,
            troco_centavos: r.troco,
          },
        });

        return {
          ok: true,
          comandaId: r.comandaId,
          total_centavos: r.total,
          troco_centavos: r.troco,
        };
      });

      notificarComanda(app, u, resultado.comandaId, "FECHAMENTO");

      return {
        ok: true,
        total_centavos: resultado.total_centavos,
        troco_centavos: resultado.troco_centavos,
      };
    },
  );

  app.post(
    "/comandas/:id/pagamentos/:pagId/estornar",
    { ...admin, schema: { params: paramsPag, body: corpoEstorno } },
    async (req) => {
      const u = req.usuario;

      const resultado = await transacao(async (c) => {
        const motivo = req.body.motivo.trim();

        const { rows } = await c.query(
          `update pagamentos p
           set estornado_em = now(), estornado_por = $4, motivo_estorno = $5
           from comandas c
           where p.id = $2 and p.comanda_id = $1 and p.estabelecimento_id = $3
             and c.estabelecimento_id = p.estabelecimento_id and c.id = p.comanda_id
             and c.status = 'ABERTA' and p.estornado_em is null
           returning p.id, p.metodo, p.valor_centavos`,
          [req.params.id, req.params.pagId, u.estabelecimento_id, u.id, motivo],
        );

        if (rows.length === 0) {
          throw erro(
            404,
            "pagamento não encontrado, já estornado, ou a comanda já está fechada",
          );
        }

        const pagamento = rows[0];

        await registrarAtividade(c, u, {
          acao: "PAGAMENTO_ESTORNADO",
          descricao: `Estornou pagamento de ${pagamento.valor_centavos} centavos via ${pagamento.metodo}`,
          entidade: "PAGAMENTO",
          entidadeId: pagamento.id,
          dados: {
            comanda_id: Number(req.params.id),
            metodo: pagamento.metodo,
            valor_centavos: pagamento.valor_centavos,
            motivo,
          },
        });

        return { ok: true };
      });

      notificarComanda(app, u, req.params.id, "ESTORNO");

      return resultado;
    },
  );
}
