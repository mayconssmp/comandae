import { pool } from '../db.js';
import { exigirAdmin } from '../autenticacao.js';

const erro = (status, mensagem) => Object.assign(new Error(mensagem), { statusCode: status });

const paramsId = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
};

const corpoAbrir = {
  type: 'object',
  required: ['valor_inicial_centavos'],
  properties: { valor_inicial_centavos: { type: 'integer', minimum: 0, maximum: 100000000 } },
  additionalProperties: false,
};

const corpoFechar = {
  type: 'object',
  required: ['pagamentos'],
  properties: {
    desconto_centavos: { type: 'integer', minimum: 0 },
    pagamentos: {
      type: 'array',
      minItems: 1,
      maxItems: 8,
      items: {
        type: 'object',
        required: ['metodo', 'valor_centavos'],
        properties: {
          metodo: { type: 'string', enum: ['PIX', 'DINHEIRO', 'DEBITO', 'CREDITO'] },
          valor_centavos: { type: 'integer', minimum: 1 },
          valor_recebido_centavos: { type: 'integer', minimum: 1 },
        },
        additionalProperties: false,
      },
    },
  },
  additionalProperties: false,
};

async function resumo(estabelecimentoId, caixaId) {
  const { rows } = await pool.query(
    `select metodo, sum(valor_centavos)::int as total
     from pagamentos where estabelecimento_id = $1 and caixa_id = $2 group by metodo`,
    [estabelecimentoId, caixaId]
  );
  const por_forma = { PIX: 0, DINHEIRO: 0, DEBITO: 0, CREDITO: 0 };
  for (const r of rows) por_forma[r.metodo] = r.total;
  const total_vendido_centavos = Object.values(por_forma).reduce((a, b) => a + b, 0);
  return { por_forma, total_vendido_centavos };
}

export default async function caixaRotas(app) {
  const admin = { preHandler: [app.autenticar, exigirAdmin] };

  app.get('/caixa', { preHandler: app.autenticar }, async (req) => {
    const { estabelecimento_id } = req.usuario;
    const { rows: [c] } = await pool.query(
      `select id, aberto_em, valor_inicial_centavos from caixas
       where estabelecimento_id = $1 and fechado_em is null`,
      [estabelecimento_id]
    );
    if (!c) return { aberto: false };
    const r = await resumo(estabelecimento_id, c.id);
    return {
      aberto: true,
      ...c,
      ...r,
      dinheiro_esperado_centavos: c.valor_inicial_centavos + r.por_forma.DINHEIRO,
    };
  });

  app.post('/caixa/abrir', { ...admin, schema: { body: corpoAbrir } }, async (req, reply) => {
    try {
      const { rows } = await pool.query(
        `insert into caixas (estabelecimento_id, aberto_por, valor_inicial_centavos)
         values ($1, $2, $3) returning id, aberto_em, valor_inicial_centavos`,
        [req.usuario.estabelecimento_id, req.usuario.id, req.body.valor_inicial_centavos]
      );
      return reply.code(201).send(rows[0]);
    } catch (e) {
      if (e.code === '23505') throw erro(409, 'já existe um caixa aberto');
      throw e;
    }
  });

  app.post('/caixa/fechar', admin, async (req) => {
    const u = req.usuario;
    const { rows: [c] } = await pool.query(
      `select id, valor_inicial_centavos from caixas
       where estabelecimento_id = $1 and fechado_em is null`,
      [u.estabelecimento_id]
    );
    if (!c) throw erro(404, 'não há caixa aberto');
    const { rows: [{ n }] } = await pool.query(
      `select count(*)::int as n from comandas
       where estabelecimento_id = $1 and status = 'ABERTA'`,
      [u.estabelecimento_id]
    );
    if (n > 0) throw erro(409, `ainda há ${n} comanda(s) aberta(s)`);
    await pool.query(
      'update caixas set fechado_por = $1, fechado_em = now() where id = $2',
      [u.id, c.id]
    );
    const r = await resumo(u.estabelecimento_id, c.id);
    return {
      ...r,
      valor_inicial_centavos: c.valor_inicial_centavos,
      dinheiro_esperado_centavos: c.valor_inicial_centavos + r.por_forma.DINHEIRO,
    };
  });

  app.post(
    '/comandas/:id/fechar',
    { ...admin, schema: { params: paramsId, body: corpoFechar } },
    async (req) => {
      const u = req.usuario;
      const { pagamentos, desconto_centavos = 0 } = req.body;
      const client = await pool.connect();
      try {
        await client.query('begin');

        const { rows: [caixa] } = await client.query(
          `select id from caixas where estabelecimento_id = $1 and fechado_em is null`,
          [u.estabelecimento_id]
        );
        if (!caixa) throw erro(409, 'abra o caixa antes de fechar contas');

        const { rows: [comanda] } = await client.query(
          `select id from comandas
           where id = $1 and estabelecimento_id = $2 and status = 'ABERTA' for update`,
          [req.params.id, u.estabelecimento_id]
        );
        if (!comanda) throw erro(404, 'comanda aberta não encontrada');

        const { rows: [t] } = await client.query(
          `select count(*)::int as itens,
                  coalesce(sum(quantidade * preco_unitario_centavos), 0)::int as subtotal
           from itens_comanda
           where estabelecimento_id = $1 and comanda_id = $2 and status = 'ATIVO'`,
          [u.estabelecimento_id, comanda.id]
        );
        if (t.itens === 0) throw erro(409, 'a comanda não tem itens ativos');
        if (desconto_centavos > t.subtotal) throw erro(400, 'desconto maior que o subtotal');

        const total = t.subtotal - desconto_centavos;
        const soma = pagamentos.reduce((a, p) => a + p.valor_centavos, 0);
        if (soma !== total) {
          throw erro(400, `os pagamentos somam ${soma} e o total é ${total}`);
        }

        let troco_total = 0;
        for (const p of pagamentos) {
          let recebido = null;
          let troco = 0;
          if (p.metodo === 'DINHEIRO') {
            recebido = p.valor_recebido_centavos ?? p.valor_centavos;
            if (recebido < p.valor_centavos) throw erro(400, 'valor recebido menor que o valor pago');
            troco = recebido - p.valor_centavos;
          } else if (p.valor_recebido_centavos !== undefined) {
            throw erro(400, 'valor recebido só se aplica a dinheiro');
          }
          troco_total += troco;
          await client.query(
            `insert into pagamentos
               (estabelecimento_id, comanda_id, caixa_id, metodo, valor_centavos,
                valor_recebido_centavos, troco_centavos, registrado_por)
             values ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [u.estabelecimento_id, comanda.id, caixa.id, p.metodo,
             p.valor_centavos, recebido, troco, u.id]
          );
        }

        await client.query(
          `update comandas
           set status = 'FECHADA', desconto_centavos = $3, total_centavos = $4,
               caixa_id = $5, fechada_em = now()
           where id = $1 and estabelecimento_id = $2`,
          [comanda.id, u.estabelecimento_id, desconto_centavos, total, caixa.id]
        );

        await client.query('commit');
        return { ok: true, total_centavos: total, troco_centavos: troco_total };
      } catch (e) {
        await client.query('rollback');
        throw e;
      } finally {
        client.release();
      }
    }
  );
}