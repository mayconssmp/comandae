import Fastify from 'fastify';
import { pool } from './db.js';
import produtosRotas from './rotas/produtos.js';

export function criarApp() {
  const app = Fastify({ logger: true });

  app.setErrorHandler((erro, req, reply) => {
    req.log.error(erro);
    const status = erro.statusCode && erro.statusCode < 500 ? erro.statusCode : 500;
    reply.code(status).send({
      erro: status === 500 ? 'erro interno' : erro.message,
    });
  });

  app.setNotFoundHandler((req, reply) => {
    reply.code(404).send({ erro: 'rota não encontrada' });
  });

  app.get('/saude', async () => {
    await pool.query('select 1');
    return { status: 'ok' };
  });

  app.register(produtosRotas);

  return app;
}