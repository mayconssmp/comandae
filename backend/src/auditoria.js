export async function registrarAtividade(
  client,
  usuario,
  { acao, descricao, entidade = null, entidadeId = null, dados = {} },
) {
  await client.query(
    `insert into historico_atividades (
       estabelecimento_id,
       usuario_id,
       acao,
       descricao,
       entidade,
       entidade_id,
       dados
     )
     values ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      usuario.estabelecimento_id,
      usuario.id,
      acao,
      descricao,
      entidade,
      entidadeId,
      JSON.stringify(dados),
    ],
  );
}
