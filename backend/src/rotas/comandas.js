import { pool } from "../db.js";
import { registrarAtividade } from "../auditoria.js";

const paramsId = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "integer", minimum: 1 } },
};

const paramsItem = {
  type: "object",
  required: ["id", "itemId"],
  properties: {
    id: { type: "integer", minimum: 1 },
    itemId: { type: "integer", minimum: 1 },
  },
};

const corpoComanda = {
  type: "object",
  required: ["tipo", "identificador"],
  properties: {
    tipo: { type: "string", enum: ["MESA", "NOME", "DELIVERY"] },
    identificador: {
      type: "string",
      minLength: 1,
      maxLength: 60,
      pattern: "\\S",
    },
  },
  additionalProperties: false,
};

const corpoItem = {
  type: "object",
  required: ["produto_id", "quantidade"],
  properties: {
    produto_id: { type: "integer", minimum: 1 },
    quantidade: { type: "integer", minimum: 1, maximum: 99 },
    observacao: { type: "string", maxLength: 140 },
  },
  additionalProperties: false,
};

const corpoCancelar = {
  type: "object",
  required: ["motivo"],
  properties: {
    motivo: {
      type: "string",
      minLength: 3,
      maxLength: 140,
      pattern: "\\S",
    },
  },
  additionalProperties: false,
};

function notificarComanda(app, usuario, comandaId, tipo) {
  app.io
    ?.to(`estabelecimento:${usuario.estabelecimento_id}`)
    .emit("comandas:atualizar", {
      tipo,
      comanda_id: Number(comandaId),
    });
}

// Executa uma operação e seu histórico na mesma transação.
async function transacao(fn) {
  const client = await pool.connect();

  try {
    await client.query("begin");

    const resultado = await fn(client);

    await client.query("commit");

    return resultado;
  } catch (erro) {
    await client.query("rollback");
    throw erro;
  } finally {
    client.release();
  }
}

export default async function comandasRotas(app) {
  const protegida = { preHandler: app.autenticar };

  // Abrir comanda
  app.post(
    "/comandas",
    { ...protegida, schema: { body: corpoComanda } },
    async (req, reply) => {
      const { tipo, identificador } = req.body;
      const u = req.usuario;

      try {
        const comanda = await transacao(async (client) => {
          const { rows } = await client.query(
            `insert into comandas
               (estabelecimento_id, identificador, tipo, aberta_por)
             values ($1, $2, $3, $4)
             returning id, identificador, tipo, status, aberta_em`,
            [u.estabelecimento_id, identificador.trim(), tipo, u.id],
          );

          const criada = rows[0];

          await registrarAtividade(client, u, {
            acao: "COMANDA_ABERTA",
            descricao: `Abriu a comanda ${criada.identificador}`,
            entidade: "COMANDA",
            entidadeId: criada.id,
            dados: {
              tipo: criada.tipo,
              identificador: criada.identificador,
            },
          });

          return criada;
        });

        notificarComanda(app, u, comanda.id, "ABERTURA");

        return reply.code(201).send(comanda);
      } catch (erro) {
        if (erro.code === "23505") {
          return reply.code(409).send({
            erro: "já existe uma mesa aberta com esse nome",
          });
        }

        throw erro;
      }
    },
  );

  // Listar comandas abertas
  app.get("/comandas", protegida, async (req) => {
    const { rows } = await pool.query(
      `select
         c.id,
         c.identificador,
         c.tipo,
         c.aberta_em,
         u.nome as aberta_por,
         coalesce(i.itens, 0)::int as itens,
         coalesce(i.total_centavos, 0)::int as total_centavos,
         coalesce(c.desconto_centavos, 0)::int as desconto_centavos,
         coalesce(p.pago_centavos, 0)::int as pago_centavos,
         coalesce(p.possui_pagamentos, false) as possui_pagamentos,
         greatest(
           0,
           coalesce(i.total_centavos, 0) -
           coalesce(c.desconto_centavos, 0)
         )::int as a_pagar_centavos,
         greatest(
           0,
           coalesce(i.total_centavos, 0) -
           coalesce(c.desconto_centavos, 0) -
           coalesce(p.pago_centavos, 0)
         )::int as falta_centavos
       from comandas c
       join usuarios u
         on u.estabelecimento_id = c.estabelecimento_id
        and u.id = c.aberta_por
       left join lateral (
         select
           count(*) filter (where status = 'ATIVO')::int as itens,
           coalesce(
             sum(quantidade * preco_unitario_centavos)
             filter (where status = 'ATIVO'),
             0
           )::int as total_centavos
         from itens_comanda
         where estabelecimento_id = c.estabelecimento_id
           and comanda_id = c.id
       ) i on true
       left join lateral (
         select
           coalesce(sum(valor_centavos), 0)::int as pago_centavos,
           count(*) > 0 as possui_pagamentos
         from pagamentos
         where estabelecimento_id = c.estabelecimento_id
           and comanda_id = c.id
           and estornado_em is null
       ) p on true
       where c.estabelecimento_id = $1
         and c.status = 'ABERTA'
       order by c.aberta_em`,
      [req.usuario.estabelecimento_id],
    );

    return rows;
  });

  // Consultar comanda, itens e pagamentos
  app.get(
    "/comandas/:id",
    { ...protegida, schema: { params: paramsId } },
    async (req, reply) => {
      const { estabelecimento_id } = req.usuario;

      const {
        rows: [comanda],
      } = await pool.query(
        `select id, identificador, tipo, status, aberta_em,
                desconto_centavos
         from comandas
         where id = $1
           and estabelecimento_id = $2`,
        [req.params.id, estabelecimento_id],
      );

      if (!comanda) {
        return reply.code(404).send({
          erro: "comanda não encontrada",
        });
      }

      const { rows: itens } = await pool.query(
        `select i.id, i.produto_id, p.nome, i.quantidade,
                i.preco_unitario_centavos, i.observacao,
                i.status, i.motivo_cancelamento,
                i.lancado_por as lancado_por_id,
                u.nome as lancado_por,
                i.lancado_em
         from itens_comanda i
         join produtos p
           on p.estabelecimento_id = i.estabelecimento_id
          and p.id = i.produto_id
         join usuarios u
           on u.estabelecimento_id = i.estabelecimento_id
          and u.id = i.lancado_por
         where i.estabelecimento_id = $1
           and i.comanda_id = $2
         order by i.lancado_em, i.id`,
        [estabelecimento_id, comanda.id],
      );

      const total_centavos = itens
        .filter((i) => i.status === "ATIVO")
        .reduce(
          (soma, i) =>
            soma + Number(i.quantidade) * Number(i.preco_unitario_centavos),
          0,
        );

      const { rows: pagamentos } = await pool.query(
        `select id, metodo, valor_centavos,
                troco_centavos, registrado_em
         from pagamentos
         where estabelecimento_id = $1
           and comanda_id = $2
           and estornado_em is null
         order by registrado_em, id`,
        [estabelecimento_id, comanda.id],
      );

      const pago_centavos = pagamentos.reduce(
        (soma, p) => soma + Number(p.valor_centavos),
        0,
      );

      const desconto_centavos = Number(comanda.desconto_centavos ?? 0);

      const a_pagar_centavos = Math.max(0, total_centavos - desconto_centavos);

      const falta_centavos = Math.max(0, a_pagar_centavos - pago_centavos);

      return {
        ...comanda,
        desconto_centavos,
        itens,
        pagamentos,
        total_centavos,
        a_pagar_centavos,
        pago_centavos,
        falta_centavos,
      };
    },
  );

  // Adicionar item à comanda
  app.post(
    "/comandas/:id/itens",
    { ...protegida, schema: { params: paramsId, body: corpoItem } },
    async (req, reply) => {
      const { produto_id, quantidade, observacao } = req.body;
      const u = req.usuario;

      const item = await transacao(async (client) => {
        const { rows: comandas } = await client.query(
          `select id, identificador
           from comandas
           where id = $1
             and estabelecimento_id = $2
             and status = 'ABERTA'
           for update`,
          [req.params.id, u.estabelecimento_id],
        );

        if (comandas.length === 0) {
          return null;
        }

        const comanda = comandas[0];

        const { rows: produtos } = await client.query(
          `select id, nome, preco_centavos
           from produtos
           where id = $1
             and estabelecimento_id = $2
             and ativo
             and disponivel`,
          [produto_id, u.estabelecimento_id],
        );

        if (produtos.length === 0) {
          return null;
        }

        const produto = produtos[0];

        const { rows } = await client.query(
          `insert into itens_comanda
             (estabelecimento_id, comanda_id, produto_id,
              quantidade, preco_unitario_centavos,
              observacao, lancado_por)
           values ($1, $2, $3, $4, $5, $6, $7)
           returning id, produto_id, quantidade,
                     preco_unitario_centavos,
                     observacao, lancado_em`,
          [
            u.estabelecimento_id,
            comanda.id,
            produto.id,
            quantidade,
            produto.preco_centavos,
            observacao?.trim() || null,
            u.id,
          ],
        );

        const criado = rows[0];

        await registrarAtividade(client, u, {
          acao: "ITEM_ADICIONADO",
          descricao: `Adicionou ${quantidade}x ${produto.nome} à comanda ${comanda.identificador}`,
          entidade: "ITEM_COMANDA",
          entidadeId: criado.id,
          dados: {
            comanda_id: comanda.id,
            comanda_identificador: comanda.identificador,
            produto_id: produto.id,
            produto_nome: produto.nome,
            quantidade,
            preco_unitario_centavos: produto.preco_centavos,
            observacao: criado.observacao,
          },
        });

        return criado;
      });

      if (!item) {
        return reply.code(404).send({
          erro: "comanda aberta ou produto disponível não encontrado",
        });
      }

      notificarComanda(app, u, req.params.id, "ITEM_ADICIONADO");

      return reply.code(201).send(item);
    },
  );

  // Cancelar item da comanda
  app.post(
    "/comandas/:id/itens/:itemId/cancelar",
    {
      ...protegida,
      schema: {
        params: paramsItem,
        body: corpoCancelar,
      },
    },
    async (req, reply) => {
      const u = req.usuario;

      const item = await transacao(async (client) => {
        const { rows: comandas } = await client.query(
          `select id, identificador, desconto_centavos
           from comandas
           where id = $1
             and estabelecimento_id = $2
             and status = 'ABERTA'
           for update`,
          [req.params.id, u.estabelecimento_id],
        );

        if (comandas.length === 0) {
          return null;
        }

        const { rows } = await client.query(
          `update itens_comanda i
           set status = 'CANCELADO',
               cancelado_por = $4,
               cancelado_em = now(),
               motivo_cancelamento = $5
           from comandas c
           where i.id = $2
             and i.comanda_id = $1
             and i.estabelecimento_id = $3
             and c.estabelecimento_id = i.estabelecimento_id
             and c.id = i.comanda_id
             and c.status = 'ABERTA'
             and i.status = 'ATIVO'
             and ($6 or i.lancado_por = $4)
             and (
               select coalesce(sum(p.valor_centavos), 0)
               from pagamentos p
               where p.estabelecimento_id = i.estabelecimento_id
                 and p.comanda_id = i.comanda_id
                 and p.estornado_em is null
             ) <= (
               select coalesce(
                 sum(x.quantidade * x.preco_unitario_centavos),
                 0
               )
               from itens_comanda x
               where x.estabelecimento_id = i.estabelecimento_id
                 and x.comanda_id = i.comanda_id
                 and x.status = 'ATIVO'
                 and x.id <> i.id
             ) - coalesce(c.desconto_centavos, 0)
           returning i.id, i.produto_id, i.quantidade,
                     i.preco_unitario_centavos, i.motivo_cancelamento`,
          [
            req.params.id,
            req.params.itemId,
            u.estabelecimento_id,
            u.id,
            req.body.motivo.trim(),
            u.nivel_acesso === "ADMIN",
          ],
        );

        if (rows.length === 0) {
          return null;
        }

        const cancelado = rows[0];
        const comanda = comandas[0];

        const { rows: produtos } = await client.query(
          `select nome
           from produtos
           where id = $1
             and estabelecimento_id = $2`,
          [cancelado.produto_id, u.estabelecimento_id],
        );

        const produtoNome =
          produtos[0]?.nome ?? `Produto #${cancelado.produto_id}`;

        await registrarAtividade(client, u, {
          acao: "ITEM_CANCELADO",
          descricao: `Cancelou ${cancelado.quantidade}x ${produtoNome} da comanda ${comanda.identificador}`,
          entidade: "ITEM_COMANDA",
          entidadeId: cancelado.id,
          dados: {
            comanda_id: comanda.id,
            comanda_identificador: comanda.identificador,
            produto_id: cancelado.produto_id,
            produto_nome: produtoNome,
            quantidade: cancelado.quantidade,
            preco_unitario_centavos: cancelado.preco_unitario_centavos,
            motivo: cancelado.motivo_cancelamento,
          },
        });

        return cancelado;
      });

      if (!item) {
        return reply.code(404).send({
          erro: "item não encontrado, já cancelado, sem permissão, ou já coberto por pagamento",
        });
      }

      notificarComanda(app, u, req.params.id, "ITEM_CANCELADO");

      return { ok: true };
    },
  );

  // Excluir comanda vazia — somente ADMIN
  app.delete(
    "/comandas/:id",
    { ...protegida, schema: { params: paramsId } },
    async (req, reply) => {
      const u = req.usuario;

      if (u.nivel_acesso !== "ADMIN") {
        return reply.code(403).send({
          erro: "somente administradores podem excluir comandas",
        });
      }

      const resultado = await transacao(async (client) => {
        const { rows } = await client.query(
          `select id, identificador, tipo
           from comandas
           where id = $1
             and estabelecimento_id = $2
             and status = 'ABERTA'
           for update`,
          [req.params.id, u.estabelecimento_id],
        );

        if (rows.length === 0) {
          return { erro: "comanda não encontrada" };
        }

        const comanda = rows[0];

        const { rows: itens } = await client.query(
          `select exists (
             select 1
             from itens_comanda
             where estabelecimento_id = $1
               and comanda_id = $2
               and status = 'ATIVO'
           ) as possui_itens`,
          [u.estabelecimento_id, comanda.id],
        );

        const { rows: pagamentos } = await client.query(
          `select exists (
             select 1
             from pagamentos
             where estabelecimento_id = $1
               and comanda_id = $2
           ) as possui_pagamentos`,
          [u.estabelecimento_id, comanda.id],
        );

        if (itens[0].possui_itens || pagamentos[0].possui_pagamentos) {
          return {
            erro: "não é possível excluir uma comanda que possui itens ativos ou pagamentos",
          };
        }

        await registrarAtividade(client, u, {
          acao: "COMANDA_EXCLUIDA",
          descricao: `Excluiu a comanda ${comanda.identificador}`,
          entidade: "COMANDA",
          entidadeId: comanda.id,
          dados: {
            tipo: comanda.tipo,
            identificador: comanda.identificador,
          },
        });

        // Remove os itens cancelados antes de excluir a comanda.
        await client.query(
          `delete from itens_comanda
           where estabelecimento_id = $1
             and comanda_id = $2
             and status = 'CANCELADO'`,
          [u.estabelecimento_id, comanda.id],
        );

        await client.query(
          `delete from comandas
           where id = $1
             and estabelecimento_id = $2`,
          [comanda.id, u.estabelecimento_id],
        );

        return { ok: true, id: comanda.id };
      });

      if (resultado.erro) {
        const status = resultado.erro === "comanda não encontrada" ? 404 : 409;

        return reply.code(status).send({
          erro: resultado.erro,
        });
      }

      notificarComanda(app, u, resultado.id, "EXCLUSAO");

      return { ok: true };
    },
  );
}
