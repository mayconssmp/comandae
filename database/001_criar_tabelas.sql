begin;

create function atualizar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create table estabelecimentos (
  id bigint generated always as identity primary key,
  nome text not null,
  cabecalho_cupom text,
  rodape_cupom text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table usuarios (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null references estabelecimentos (id),
  nome text not null,
  nivel_acesso text not null check (nivel_acesso in ('GARCOM', 'ADMIN')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index usuarios_estabelecimento_idx on usuarios (estabelecimento_id);

create table categorias (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null references estabelecimentos (id),
  nome text not null,
  ordem integer not null default 0,
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (estabelecimento_id, nome),
  unique (estabelecimento_id, id)
);

create table produtos (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null,
  categoria_id bigint not null,
  nome text not null,
  preco_centavos integer not null check (preco_centavos >= 0),
  custo_centavos integer check (custo_centavos >= 0),
  estoque_atual integer,
  disponivel boolean not null default true,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (estabelecimento_id, nome),
  foreign key (estabelecimento_id, categoria_id)
    references categorias (estabelecimento_id, id)
);

create index produtos_categoria_idx on produtos (estabelecimento_id, categoria_id);

create trigger estabelecimentos_atualizado_em before update on estabelecimentos
  for each row execute function atualizar_atualizado_em();
create trigger usuarios_atualizado_em before update on usuarios
  for each row execute function atualizar_atualizado_em();
create trigger categorias_atualizado_em before update on categorias
  for each row execute function atualizar_atualizado_em();
create trigger produtos_atualizado_em before update on produtos
  for each row execute function atualizar_atualizado_em();

alter table estabelecimentos enable row level security;
alter table usuarios enable row level security;
alter table categorias enable row level security;
alter table produtos enable row level security;

commit;