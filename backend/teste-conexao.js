import pg from "pg";

const { Client } = pg;

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL não encontrada.");
  process.exit(1);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

try {
  await client.connect();

  const { rows } = await client.query(`
    SELECT
      current_user AS usuario,
      r.rolsuper AS superusuario,
      r.rolbypassrls AS ignora_rls
    FROM pg_roles r
    WHERE r.rolname = current_user;
  `);

  console.table(rows);
} catch (erro) {
  console.error("Falha na conexão:", erro.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
