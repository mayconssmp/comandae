import Fastify from 'fastify';
import { pool } from './db.js';

const app = Fastify({ logger: true });

app.get('/saude', async () => {
  await pool.query('select 1');
  return { status: 'ok' };
});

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

const porta = Number(process.env.PORT) || 3000;
await app.listen({ port: porta, host: '127.0.0.1' });