import { pool } from './db.js';
import { hashToken } from './seguranca.js';

export async function autenticar(req, reply) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return reply.code(401).send({ erro: 'não autenticado' });
  }
  const { rows } = await pool.query(
    `update sessoes s set ultimo_acesso = now()
     from usuarios u
     where s.token_hash = $1
       and s.encerrada_em is null and s.expira_em > now()
       and u.estabelecimento_id = s.estabelecimento_id and u.id = s.usuario_id
       and u.ativo
     returning s.id as sessao_id, u.id, u.estabelecimento_id, u.nome, u.nivel_acesso`,
    [hashToken(token)]
  );
  if (rows.length === 0) {
    return reply.code(401).send({ erro: 'sessão inválida ou expirada' });
  }
  const { sessao_id, ...usuario } = rows[0];
  req.usuario = usuario;
  req.sessaoId = sessao_id;
  
}
export async function exigirAdmin(req, reply) {
  if (req.usuario.nivel_acesso !== 'ADMIN') {
    return reply.code(403).send({ erro: 'apenas o administrador pode fazer isso' });
  }
}