import { pool } from "../db.js";
import { exigirAdmin } from "../autenticacao.js";

const FUSO = process.env.FUSO_HORARIO ?? "America/Sao_Paulo";

const DIAS = { hoje: 1, semana: 7, mes: 30 };

const FORMAS = ["PIX", "DINHEIRO", "DEBITO", "CREDITO"];

const querystring = {
  type: "object",
  properties: {
    periodo: { type: "string", enum: Object.keys(DIAS) },
  },
  additionalProperties: false,
};

const arredondar = (n) => Math.round(n * 10) / 10;

function curvaAbc(linhas) {
  const total = linhas.reduce((s, l) => s + l.centavos, 0);
  let acumulado = 0;

  return linhas.map((l, i) => {
    acumulado += l.centavos;
    const fracao = total > 0 ? acumulado / total : 1;
    const classe = i === 0 || fracao <= 0.8 ? "A" : fracao <= 0.95 ? "B" : "C";

    return {
      produto_id: Number(l.produto_id),
      nome: l.nome,
      quantidade: l.quantidade,
      centavos: l.centavos,
      percentual: total > 0 ? arredondar((l.centavos / total) * 100) : 0,
      acumulado_percentual: arredondar(fracao * 100),
      classe: total > 0 ? classe : "C",
    };
  });
}

export default async function painelRotas(app) {
  app.get(
    "/painel",
    {
      preHandler: [app.autenticar, exigirAdmin],
      schema: { querystring },
    },
    async (req) => {
      const { estabelecimento_id } = req.usuario;
      const periodo = req.query.periodo ?? "hoje";

      const {
        rows: [{ inicio }],
      } = await pool.query(
        `select (date_trunc('day', now() at time zone $1)
                 - make_interval(days => $2)) at time zone $1 as inicio`,
        [FUSO, DIAS[periodo] - 1],
      );

      const fechadas = `c.estabelecimento_id = $1
                        and c.status = 'FECHADA'
                        and c.fechada_em >= $2`;

      const consultas = [
        pool.query(
          `select count(*)::int as comandas,
                  coalesce(sum(c.total_centavos), 0)::int as faturamento
           from comandas c
           where ${fechadas}`,
          [estabelecimento_id, inicio],
        ),

        pool.query(
          `select p.metodo, sum(p.valor_centavos)::int as total
           from pagamentos p
           join comandas c
             on c.estabelecimento_id = p.estabelecimento_id
            and c.id = p.comanda_id
           where ${fechadas} and p.estornado_em is null
           group by p.metodo`,
          [estabelecimento_id, inicio],
        ),

        periodo === "hoje"
          ? pool.query(
              `select extract(hour from c.fechada_em at time zone $3)::int as hora,
                      count(*)::int as comandas
               from comandas c
               where ${fechadas}
               group by 1
               order by 1`,
              [estabelecimento_id, inicio, FUSO],
            )
          : Promise.resolve({ rows: [] }),

        periodo === "semana"
          ? pool.query(
              `with calendario as (
                 select generate_series(
                   (now() at time zone $3)::date - 6,
                   (now() at time zone $3)::date,
                   interval '1 day'
                 )::date as data
               ),
               movimento as (
                 select (c.fechada_em at time zone $3)::date as data,
                        count(*)::int as comandas
                 from comandas c
                 where ${fechadas}
                 group by 1
               )
               select extract(isodow from cal.data)::int as dia,
                      coalesce(m.comandas, 0)::int as comandas
               from calendario cal
               left join movimento m on m.data = cal.data
               order by dia`,
              [estabelecimento_id, inicio, FUSO],
            )
          : periodo === "mes"
            ? pool.query(
                `with calendario as (
                   select generate_series(
                     (now() at time zone $3)::date - 29,
                     (now() at time zone $3)::date,
                     interval '1 day'
                   )::date as data
                 ),
                 movimento as (
                   select (c.fechada_em at time zone $3)::date as data,
                          count(*)::int as comandas
                   from comandas c
                   where ${fechadas}
                   group by 1
                 )
                 select to_char(cal.data, 'DD/MM') as data,
                        coalesce(m.comandas, 0)::int as comandas
                 from calendario cal
                 left join movimento m on m.data = cal.data
                 order by cal.data`,
                [estabelecimento_id, inicio, FUSO],
              )
            : Promise.resolve({ rows: [] }),

        pool.query(
          `select pr.id as produto_id, pr.nome,
                  sum(i.quantidade)::int as quantidade,
                  sum(i.quantidade * i.preco_unitario_centavos)::int as centavos
           from itens_comanda i
           join comandas c
             on c.estabelecimento_id = i.estabelecimento_id
            and c.id = i.comanda_id
           join produtos pr
             on pr.estabelecimento_id = i.estabelecimento_id
            and pr.id = i.produto_id
           where ${fechadas} and i.status = 'ATIVO'
           group by pr.id, pr.nome
           order by centavos desc, pr.nome`,
          [estabelecimento_id, inicio],
        ),
      ];

      const [totais, formas, horas, dias, produtos] =
        await Promise.all(consultas);

      const { comandas, faturamento } = totais.rows[0];

      const por_forma = Object.fromEntries(FORMAS.map((f) => [f, 0]));
      for (const r of formas.rows) {
        por_forma[r.metodo] = r.total;
      }

      return {
        periodo,
        inicio,
        fuso: FUSO,
        faturamento_centavos: faturamento,
        comandas,
        ticket_medio_centavos:
          comandas > 0 ? Math.round(faturamento / comandas) : 0,
        por_forma,
        por_hora: horas.rows,
        por_dia: dias.rows,
        abc: curvaAbc(produtos.rows),
      };
    },
  );
}
