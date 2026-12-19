import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

export async function hashPin(pin) {
  const sal = randomBytes(16);
  const chave = await scryptAsync(pin, sal, 32);
  return `${sal.toString('hex')}:${chave.toString('hex')}`;
}

export async function verificarPin(pin, guardado) {
  const [salHex, chaveHex] = guardado.split(':');
  const chave = await scryptAsync(pin, Buffer.from(salHex, 'hex'), 32);
  return timingSafeEqual(chave, Buffer.from(chaveHex, 'hex'));
}

export function gerarToken() {
  return randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}