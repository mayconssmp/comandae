import { pool } from "../db.js";
import { exigirAdmin } from "../autenticacao.js";
import { hashPin } from "../seguranca.js";

const erro = (status, mensagem) =>
  Object.assign(new Error(mensagem), { statusCode: status });

function traduzir(e, duplicado) {
  if (e.code === "23505") throw erro(409, duplicado);
  if (e.code === "23503") throw erro(400, "referência inválida");
  throw e;
}

const paramsId = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "integer", minimum: 1 } },
};
const nome = { type: "string", minLength: 1, maxLength: 60, pattern: "\\S" };
const centavos = { type: "integer", minimum: 0, maximum: 100000000 };
const pin = { type: "string", pattern: "^[0-9]{4,6}$" };
const nivel = { type: "string", enum: ["GARCOM", "ADMIN"] };

async function atualizar(tabela, retorno, campos, req) {
  const corpo = { ...req.body };
  if (typeof corpo.nome === "string") corpo.nome = corpo.nome.trim();
  const sets = [];
  const valores = [];
  for (const campo of campos) {
    if (corpo[campo] !== undefined) {
      valores.push(corpo[campo]);
      sets.push(`${campo} = $${valores.length}`);
    }
  }
  valores.push(req.params.id, req.usuario.estabelecimento_id);
  const n = valores.length;
  const { rows } = await pool.query(
    `update ${tabela} set ${sets.join(", ")}
     where id = $${n - 1} and estabelecimento_id = $${n} returning ${retorno}`,
    valores,
  );
  if (rows.length === 0) throw erro(404, "não encontrado");
  return rows[0];
}

export default async function cadastrosRotas(app) {
  const admin = { preHandler: [app.autenticar, exigirAdmin] };

  app.get(
    "/lojas/:codigo",
    {
      schema: {
        params: {
          type: "object",
          properties: { codigo: { type: "string", maxLength: 30 } },
        },
      },
    },
    async (req, reply) => {
      const { rows } = await pool.query(
        "select id, nome from estabelecimentos where codigo = lower($1)",
        [req.params.codigo],
      );
      if (rows.length === 0)
        return reply.code(404).send({ erro: "loja não encontrada" });
      return rows[0];
    },
  );

  app.get("/admin/categorias", admin, async (req) => {
    const { rows } = await pool.query(
      `select id, nome, ordem, ativa from categorias
       where estabelecimento_id = $1 order by ordem, nome`,
      [req.usuario.estabelecimento_id],
    );
    return rows;
  });

  app.post(
    "/admin/categorias",
    {
      ...admin,
      schema: {
        body: {
          type: "object",
          required: ["nome"],
          properties: {
            nome,
            ordem: { type: "integer", minimum: 0, maximum: 999 },
          },
          additionalProperties: false,
        },
      },
    },
    async (req, reply) => {
      try {
        const { rows } = await pool.query(
          `insert into categorias (estabelecimento_id, nome, ordem)
           values ($1, $2, $3) returning id, nome, ordem, ativa`,
          [
            req.usuario.estabelecimento_id,
            req.body.nome.trim(),
            req.body.ordem ?? 0,
          ],
        );
        return reply.code(201).send(rows[0]);
      } catch (e) {
        traduzir(e, "já existe uma categoria com esse nome");
      }
    },
  );

  app.patch(
    "/admin/categorias/:id",
    {
      ...admin,
      schema: {
        params: paramsId,
        body: {
          type: "object",
          minProperties: 1,
          properties: {
            nome,
            ordem: { type: "integer", minimum: 0, maximum: 999 },
            ativa: { type: "boolean" },
          },
          additionalProperties: false,
        },
      },
    },
    async (req) => {
      try {
        return await atualizar(
          "categorias",
          "id, nome, ordem, ativa",
          ["nome", "ordem", "ativa"],
          req,
        );
      } catch (e) {
        traduzir(e, "já existe uma categoria com esse nome");
      }
    },
  );

  app.delete(
    "/admin/categorias/:id",
    { ...admin, schema: { params: paramsId } },
    async (req, reply) => {
      try {
        const { rowCount } = await pool.query(
          "delete from categorias where id = $1 and estabelecimento_id = $2",
          [req.params.id, req.usuario.estabelecimento_id],
        );
        if (rowCount === 0) throw erro(404, "não encontrado");
        return reply.code(204).send();
      } catch (e) {
        if (e.code === "23503")
          throw erro(
            409,
            "esta categoria ainda tem produtos; exclua ou mude os produtos de categoria antes",
          );
        throw e;
      }
    },
  );

  app.get("/admin/produtos", admin, async (req) => {
    const { rows } = await pool.query(
      `select p.id, p.nome, p.categoria_id, c.nome as categoria, p.preco_centavos,
              p.custo_centavos, p.disponivel, p.ativo
       from produtos p
       join categorias c
         on c.estabelecimento_id = p.estabelecimento_id and c.id = p.categoria_id
       where p.estabelecimento_id = $1 order by c.ordem, p.nome`,
      [req.usuario.estabelecimento_id],
    );
    return rows;
  });

  app.post(
    "/admin/produtos",
    {
      ...admin,
      schema: {
        body: {
          type: "object",
          required: ["categoria_id", "nome", "preco_centavos"],
          properties: {
            categoria_id: { type: "integer", minimum: 1 },
            nome,
            preco_centavos: centavos,
            custo_centavos: centavos,
            disponivel: { type: "boolean" },
          },
          additionalProperties: false,
        },
      },
    },
    async (req, reply) => {
      const b = req.body;
      try {
        const { rows } = await pool.query(
          `insert into produtos
             (estabelecimento_id, categoria_id, nome, preco_centavos, custo_centavos, disponivel)
           values ($1, $2, $3, $4, $5, $6)
           returning id, nome, categoria_id, preco_centavos, custo_centavos, disponivel, ativo`,
          [
            req.usuario.estabelecimento_id,
            b.categoria_id,
            b.nome.trim(),
            b.preco_centavos,
            b.custo_centavos ?? null,
            b.disponivel ?? true,
          ],
        );
        return reply.code(201).send(rows[0]);
      } catch (e) {
        traduzir(e, "já existe um produto com esse nome");
      }
    },
  );

  app.patch(
    "/admin/produtos/:id",
    {
      ...admin,
      schema: {
        params: paramsId,
        body: {
          type: "object",
          minProperties: 1,
          properties: {
            nome,
            categoria_id: { type: "integer", minimum: 1 },
            preco_centavos: centavos,
            custo_centavos: {
              type: ["integer", "null"],
              minimum: 0,
              maximum: 100000000,
            },
            disponivel: { type: "boolean" },
            ativo: { type: "boolean" },
          },
          additionalProperties: false,
        },
      },
    },
    async (req) => {
      try {
        return await atualizar(
          "produtos",
          "id, nome, categoria_id, preco_centavos, custo_centavos, disponivel, ativo",
          [
            "nome",
            "categoria_id",
            "preco_centavos",
            "custo_centavos",
            "disponivel",
            "ativo",
          ],
          req,
        );
      } catch (e) {
        traduzir(e, "já existe um produto com esse nome");
      }
    },
  );

  app.delete(
    "/admin/produtos/:id",
    { ...admin, schema: { params: paramsId } },
    async (req, reply) => {
      try {
        const { rowCount } = await pool.query(
          "delete from produtos where id = $1 and estabelecimento_id = $2",
          [req.params.id, req.usuario.estabelecimento_id],
        );
        if (rowCount === 0) throw erro(404, "não encontrado");
        return reply.code(204).send();
      } catch (e) {
        if (e.code === "23503")
          throw erro(
            409,
            "este produto já foi vendido e não pode ser excluído; desative-o",
          );
        throw e;
      }
    },
  );

  app.get("/admin/usuarios", admin, async (req) => {
    const { rows } = await pool.query(
      `select id, nome, nivel_acesso, ativo, pin_hash is not null as tem_pin
       from usuarios where estabelecimento_id = $1 order by ativo desc, nome`,
      [req.usuario.estabelecimento_id],
    );
    return rows;
  });

  app.post(
    "/admin/usuarios",
    {
      ...admin,
      schema: {
        body: {
          type: "object",
          required: ["nome", "nivel_acesso", "pin"],
          properties: { nome, nivel_acesso: nivel, pin },
          additionalProperties: false,
        },
      },
    },
    async (req, reply) => {
      const b = req.body;
      try {
        const { rows } = await pool.query(
          `insert into usuarios (estabelecimento_id, nome, nivel_acesso, pin_hash)
           values ($1, $2, $3, $4) returning id, nome, nivel_acesso, ativo`,
          [
            req.usuario.estabelecimento_id,
            b.nome.trim(),
            b.nivel_acesso,
            await hashPin(b.pin),
          ],
        );
        return reply.code(201).send(rows[0]);
      } catch (e) {
        traduzir(e, "já existe um funcionário com esse nome");
      }
    },
  );

  app.patch(
    "/admin/usuarios/:id",
    {
      ...admin,
      schema: {
        params: paramsId,
        body: {
          type: "object",
          minProperties: 1,
          properties: { nome, nivel_acesso: nivel, ativo: { type: "boolean" } },
          additionalProperties: false,
        },
      },
    },
    async (req) => {
      const proprio = String(req.params.id) === String(req.usuario.id);
      if (
        proprio &&
        (req.body.ativo === false || req.body.nivel_acesso === "GARCOM")
      ) {
        throw erro(400, "você não pode desativar nem rebaixar a si mesmo");
      }
      try {
        const u = await atualizar(
          "usuarios",
          "id, nome, nivel_acesso, ativo",
          ["nome", "nivel_acesso", "ativo"],
          req,
        );
        if (req.body.ativo === false) {
          await pool.query(
            "update sessoes set encerrada_em = now() where usuario_id = $1 and encerrada_em is null",
            [u.id],
          );
        }
        return u;
      } catch (e) {
        traduzir(e, "já existe um funcionário com esse nome");
      }
    },
  );

  app.put(
    "/admin/usuarios/:id/pin",
    {
      ...admin,
      schema: {
        params: paramsId,
        body: {
          type: "object",
          required: ["pin"],
          properties: { pin },
          additionalProperties: false,
        },
      },
    },
    async (req) => {
      const { rows } = await pool.query(
        `update usuarios set pin_hash = $1, pin_tentativas = 0, pin_bloqueado_ate = null
         where id = $2 and estabelecimento_id = $3 returning id`,
        [
          await hashPin(req.body.pin),
          req.params.id,
          req.usuario.estabelecimento_id,
        ],
      );
      if (rows.length === 0) throw erro(404, "não encontrado");
      if (String(req.params.id) !== String(req.usuario.id)) {
        await pool.query(
          "update sessoes set encerrada_em = now() where usuario_id = $1 and encerrada_em is null",
          [req.params.id],
        );
      }
      return { ok: true };
    },
  );
}
