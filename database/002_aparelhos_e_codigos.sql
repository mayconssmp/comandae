begin;

alter table usuarios add unique (estabelecimento_id, id);

create table aparelhos (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null,
  usuario_id bigint not null,
  nome text,
  plataforma text check (plataforma in ('ANDROID', 'IOS')),
  aparelho_impressao boolean not null default false,
  token_hash text not null unique,
  vinculado_por bigint,
  vinculado_em timestamptz not null default now(),
  ultimo_acesso timestamptz,
  desvinculado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  foreign key (estabelecimento_id, usuario_id)
    references usuarios (estabelecimento_id, id),
  foreign key (estabelecimento_id, vinculado_por)
    references usuarios (estabelecimento_id, id)
);

create unique index aparelhos_usuario_ativo_idx
  on aparelhos (usuario_id) where desvinculado_em is null;

create unique index aparelhos_impressao_idx
  on aparelhos (estabelecimento_id)
  where aparelho_impressao and desvinculado_em is null;

create index aparelhos_estabelecimento_idx on aparelhos (estabelecimento_id);

create table codigos_vinculo (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null,
  usuario_id bigint not null,
  codigo_hash text not null unique,
  criado_por bigint,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '5 minutes',
  usado_em timestamptz,
  aparelho_id bigint references aparelhos (id),
  foreign key (estabelecimento_id, usuario_id)
    references usuarios (estabelecimento_id, id),
  foreign key (estabelecimento_id, criado_por)
    references usuarios (estabelecimento_id, id)
);

create index codigos_vinculo_usuario_idx on codigos_vinculo (usuario_id);

create trigger aparelhos_atualizado_em before update on aparelhos
  for each row execute function atualizar_atualizado_em();

alter table aparelhos enable row level security;
alter table codigos_vinculo enable row level security;

commit;