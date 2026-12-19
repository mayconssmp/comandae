import { pool } from "../src/db.js";
import { hashPin } from "../src/seguranca.js";
import cadastrosRotas from "./rotas/cadastros.js";

const [codigo, nomeLoja, dono, pin] = process.argv.slice(2);

if (
  !/^[a-z0-9-]{3,30}$/.test(codigo ?? "") ||
  !nomeLoja ||
  !dono ||
  !/^\d{4,6}$/.test(pin ?? "")
) {
  console.error(
    'Uso: node --env-file=.env scripts/criar-loja.js <codigo> "<nome da loja>" "<nome do dono>" <pin>',
  );
  process.exit(1);
}

const client = await pool.connect();
try {
  await client.query("begin");
  const {
    rows: [loja],
  } = await client.query(
    `insert into estabelecimentos (nome, codigo, cabecalho_cupom, rodape_cupom)
     values ($1::text, $2, upper($1::text), 'Documento sem valor fiscal') returning id`,
    [nomeLoja, codigo],
  );
  await client.query(
    `insert into categorias (estabelecimento_id, nome, ordem)
     select $1::bigint, c.nome, c.ordem
     from (values ('Bebidas', 1), ('Lanches', 2), ('Porções', 3), ('Salgados', 4), ('Doces', 5)) as c (nome, ordem)`,
    [loja.id],
  );
  await client.query(
    `insert into usuarios (estabelecimento_id, nome, nivel_acesso, pin_hash)
     values ($1, $2, 'ADMIN', $3)`,
    [loja.id, dono, await hashPin(pin)],
  );
  await client.query("commit");
  console.log(`Loja criada. Código de acesso: ${codigo}`);
} catch (e) {
  await client.query("rollback");
  console.error(
    e.code === "23505"
      ? "Já existe uma loja com esse código."
      : `Erro: ${e.message}`,
  );
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
