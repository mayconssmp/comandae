import { pool } from "../db.js";
import { exigirAdmin } from "../autenticacao.js";

const schema = {
  querystring: {
    type: "object",
    properties: {
      de: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      ate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      usuario_id: { type: "integer", minimum: 1 },
      acao: { type: "string", minLength: 1, maxLength: 60 },
      comanda_id: { type: "integer", minimum: 1 },
      pagina: { type: "integer", minimum: 1 },
      limite: { type: "integer", minimum: 1, maximum: 100 },
    },
    additionalProperties: false,
  },
};

export default async function historicoRotas(app) {
  app.get(
    "/historico",
    {
      schema,
      preHandler: [app.autenticar, exigirAdmin],
    },
    async (req) => {
      const {
        de,
        ate,
        usuario_id,
        acao,
        comanda_id,
        pagina = 1,
        limite = 50,
      } = req.query;

      const valores = [req.usuario.estabelecimento_id];
      const filtros = ["h.estabelecimento_id = $1"];

      if (de) {
        valores.push(de);
        filtros.push(`h.criado_em >= $${valores.length}::date`);
      }

      if (ate) {
        valores.push(ate);
        filtros.push(
          `h.criado_em < ($${valores.length}::date + interval '1 day')`,
        );
      }

      if (usuario_id) {
        valores.push(usuario_id);
        filtros.push(`h.usuario_id = $${valores.length}`);
      }

      if (acao) {
        valores.push(acao);
        filtros.push(`h.acao = $${valores.length}`);
      }

      if (comanda_id) {
        valores.push(String(comanda_id));
        const posicao = valores.length;

        filtros.push(
          `(h.entidade_id::text = $${posicao}
            OR h.dados->>'comanda_id' = $${posicao})`,
        );
      }

      const where = filtros.join(" AND ");

      const totalResultado = await pool.query(
        `select count(*)::integer as total
         from historico_atividades h
         where ${where}`,
        valores,
      );

      const total = totalResultado.rows[0].total;
      const offset = (pagina - 1) * limite;

      const parametrosLista = [...valores, limite, offset];

      const resultado = await pool.query(
        `select
           h.id,
           h.acao,
           h.descricao,
           h.entidade,
           h.entidade_id,
           h.dados,
           h.criado_em,
           h.usuario_id,
           u.nome as usuario_nome
         from historico_atividades h
         join usuarios u
           on u.id = h.usuario_id
          and u.estabelecimento_id = h.estabelecimento_id
         where ${where}
         order by h.criado_em desc, h.id desc
         limit $${valores.length + 1}
         offset $${valores.length + 2}`,
        parametrosLista,
      );

      return {
        atividades: resultado.rows,
        total,
        pagina,
        limite,
        total_paginas: Math.ceil(total / limite),
      };
    },
  );
}
