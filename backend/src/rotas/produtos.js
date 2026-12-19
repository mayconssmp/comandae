import { pool } from '../db.js';

export default async function produtosRotas(app) {
  app.get('/produtos', { preHandler: app.autenticar }, async (req) => {
    const { rows } = await pool.query(
      `select p.id, p.nome, p.preco_centavos, p.disponivel,
              c.id as categoria_id, c.nome as categoria
       from produtos p
       join categorias c
         on c.estabelecimento_id = p.estabelecimento_id and c.id = p.categoria_id
       where p.estabelecimento_id = $1 and p.ativo and c.ativa
       order by c.ordem, p.nome`,
      [req.usuario.estabelecimento_id]
    );
    return rows;
  });
}