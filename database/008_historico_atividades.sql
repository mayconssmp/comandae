
begin;

create table historico_atividades (
  id bigint generated always as identity primary key,

  estabelecimento_id bigint not null
    references estabelecimentos (id),

  usuario_id bigint not null,

  acao text not null,
  descricao text not null,

  entidade text,
  entidade_id bigint,

  dados jsonb not null default '{}'::jsonb,

  criado_em timestamptz not null default now(),

  foreign key (estabelecimento_id, usuario_id)
    references usuarios (estabelecimento_id, id)
);

create index historico_atividades_data_idx
  on historico_atividades (estabelecimento_id, criado_em desc);

create index historico_atividades_usuario_idx
  on historico_atividades (estabelecimento_id, usuario_id);

create index historico_atividades_entidade_idx
  on historico_atividades (estabelecimento_id, entidade, entidade_id);

alter table historico_atividades enable row level security;

commit;
