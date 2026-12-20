begin;

create table movimentos_caixa (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null,
  caixa_id bigint not null,
  tipo text not null check (tipo in ('SANGRIA', 'SUPRIMENTO')),
  valor_centavos integer not null check (valor_centavos > 0),
  motivo text not null check (length(btrim(motivo)) >= 3),
  registrado_por bigint not null,
  registrado_em timestamptz not null default now(),
  foreign key (estabelecimento_id, caixa_id)
    references caixas (estabelecimento_id, id),
  foreign key (estabelecimento_id, registrado_por)
    references usuarios (estabelecimento_id, id)
);

create index movimentos_caixa_idx on movimentos_caixa (estabelecimento_id, caixa_id);

alter table movimentos_caixa enable row level security;

commit;