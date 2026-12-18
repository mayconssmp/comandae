import Fastify from 'fastify';
import { pool } from './db.js';
import produtosRotas from './rotas/produtos.js';

export function criarApp() {
  const app = Fastify({ logger: true });

  app.get('/saude', async () => {
    await pool.query('select 1');
    return { status: 'ok' };
  });

  app.register(produtosRotas);

  return app;
}