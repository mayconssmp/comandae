import pg from 'pg';

const { Client } = pg;

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL não encontrada. Rode com: node --env-file=.env teste-conexao.js');
  process.exit(1);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

try {
  await client.connect();
  const resultado = await client.query('select version()');
  console.log('Conectado com sucesso!');
  console.log(resultado.rows[0].version);
} catch (erro) {
  console.error('Falha na conexão:', erro.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}