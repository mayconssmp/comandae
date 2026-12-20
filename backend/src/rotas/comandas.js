import { pool } from "../db.js";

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

export default async function comandasRotas(app) {
  const protegida = { preHandler: app.autenticar };

  // Abrir comanda
  app.post(
    "/comandas",
    { ...protegida, schema: { body: corpoComanda } },
    async (req, reply) => {
      const { tipo, identificador } = req.body;

      try {
        const { rows } = await pool.query(
          `insert into comandas
             (estabelecimento_id, identificador, tipo, aberta_por)
           values ($1, $2, $3, $4)
           returning id, identificador, tipo, status, aberta_em`,
          [
            req.usuario.estabelecimento_id,
            identificador.trim(),
            tipo,
            req.usuario.id,
          ],
        );

        return reply.code(201).send(rows[0]);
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
           coalesce(sum(valor_centavos), 0)::int as pago_centavos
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

      // Subtotal dos itens ativos
      const total_centavos = itens
        .filter((i) => i.status === "ATIVO")
        .reduce(
          (soma, i) =>
            soma + Number(i.quantidade) * Number(i.preco_unitario_centavos),
          0,
        );

      // Buscar pagamentos não estornados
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

      // Calcular valores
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

      const { rows } = await pool.query(
        `insert into itens_comanda
           (estabelecimento_id, comanda_id, produto_id,
            quantidade, preco_unitario_centavos,
            observacao, lancado_por)
         select c.estabelecimento_id, c.id, p.id, $3::int,
                p.preco_centavos, $4::text, $5::bigint
         from comandas c
         join produtos p
           on p.estabelecimento_id = c.estabelecimento_id
          and p.id = $2
         where c.id = $1
           and c.estabelecimento_id = $6
           and c.status = 'ABERTA'
           and p.ativo
           and p.disponivel
         returning id, produto_id, quantidade,
                   preco_unitario_centavos,
                   observacao, lancado_em`,
        [
          req.params.id,
          produto_id,
          quantidade,
          observacao?.trim() || null,
          req.usuario.id,
          req.usuario.estabelecimento_id,
        ],
      );

      if (rows.length === 0) {
        return reply.code(404).send({
          erro: "comanda aberta ou produto disponível não encontrado",
        });
      }

      return reply.code(201).send(rows[0]);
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

      const { rows } = await pool.query(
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
         returning i.id`,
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
        return reply.code(404).send({
          erro: "item não encontrado, já cancelado, sem permissão, ou já coberto por pagamento",
        });
      }

      return { ok: true };
    },
  );
}
