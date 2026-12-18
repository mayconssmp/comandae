import { pool } from '../db.js';

export default async function produtosRotas(app) {
  app.get('/estabelecimentos/:id/produtos', async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return reply.code(400).send({ erro: 'id inválido' });
    }
    const { rows } = await pool.query(
      `select p.id, p.nome, p.preco_centavos, p.disponivel,
              c.id as categoria_id, c.nome as categoria
       from produtos p
       join categorias c
         on c.estabelecimento_id = p.estabelecimento_id and c.id = p.categoria_id
       where p.estabelecimento_id = $1 and p.ativo and c.ativa
       order by c.ordem, p.nome`,
      [id]
    );
    return rows;
  });
}