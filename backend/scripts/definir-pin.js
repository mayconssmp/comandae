import { pool } from '../src/db.js';
import { hashPin } from '../src/seguranca.js';

const [nome, pin] = process.argv.slice(2);

if (!nome || !/^\d{4,6}$/.test(pin ?? '')) {
  console.error('Uso: node --env-file=.env scripts/definir-pin.js <nome> <pin de 4 a 6 dígitos>');
  process.exit(1);
}

try {
  const { rows } = await pool.query(
    'select id from usuarios where nome = $1 and ativo',
    [nome]
  );
  if (rows.length !== 1) {
    console.error('Usuário não encontrado, ou há mais de um com esse nome.');
    process.exitCode = 1;
  } else {
    await pool.query(
      `update usuarios
       set pin_hash = $1, pin_tentativas = 0, pin_bloqueado_ate = null
       where id = $2`,
      [await hashPin(pin), rows[0].id]
    );
    console.log('PIN definido.');
  }
} finally {
  await pool.end();
}