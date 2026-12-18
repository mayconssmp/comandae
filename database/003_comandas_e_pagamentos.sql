begin;

alter table produtos add unique (estabelecimento_id, id);

create table caixas (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null references estabelecimentos (id),
  aberto_por bigint not null,
  fechado_por bigint,
  valor_inicial_centavos integer not null default 0 check (valor_inicial_centavos >= 0),
  aberto_em timestamptz not null default now(),
  fechado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (estabelecimento_id, id),
  foreign key (estabelecimento_id, aberto_por) references usuarios (estabelecimento_id, id),
  foreign key (estabelecimento_id, fechado_por) references usuarios (estabelecimento_id, id)
);

create unique index caixas_aberto_idx on caixas (estabelecimento_id) where fechado_em is null;

create table comandas (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null references estabelecimentos (id),
  identificador text not null,
  tipo text not null check (tipo in ('MESA', 'NOME', 'DELIVERY', 'AVULSO')),
  status text not null default 'ABERTA' check (status in ('ABERTA', 'FECHADA', 'CANCELADA')),
  aberta_por bigint not null,
  caixa_id bigint,
  desconto_centavos integer not null default 0 check (desconto_centavos >= 0),
  total_centavos integer check (total_centavos >= 0),
  aberta_em timestamptz not null default now(),
  fechada_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (estabelecimento_id, id),
  check (status <> 'FECHADA' or (total_centavos is not null and fechada_em is not null and caixa_id is not null)),
  foreign key (estabelecimento_id, aberta_por) references usuarios (estabelecimento_id, id),
  foreign key (estabelecimento_id, caixa_id) references caixas (estabelecimento_id, id)
);

create unique index comandas_mesa_aberta_idx
  on comandas (estabelecimento_id, identificador)
  where status = 'ABERTA' and tipo = 'MESA';

create index comandas_status_idx on comandas (estabelecimento_id, status);

create table itens_comanda (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null,
  comanda_id bigint not null,
  produto_id bigint not null,
  quantidade integer not null check (quantidade > 0),
  preco_unitario_centavos integer not null check (preco_unitario_centavos >= 0),
  observacao text,
  status text not null default 'ATIVO' check (status in ('ATIVO', 'CANCELADO')),
  lancado_por bigint not null,
  lancado_em timestamptz not null default now(),
  cancelado_por bigint,
  cancelado_em timestamptz,
  motivo_cancelamento text,
  check (status = 'ATIVO' or (cancelado_por is not null and cancelado_em is not null and motivo_cancelamento is not null)),
  foreign key (estabelecimento_id, comanda_id) references comandas (estabelecimento_id, id),
  foreign key (estabelecimento_id, produto_id) references produtos (estabelecimento_id, id),
  foreign key (estabelecimento_id, lancado_por) references usuarios (estabelecimento_id, id),
  foreign key (estabelecimento_id, cancelado_por) references usuarios (estabelecimento_id, id)
);

create index itens_comanda_idx on itens_comanda (estabelecimento_id, comanda_id);

create table pagamentos (
  id bigint generated always as identity primary key,
  estabelecimento_id bigint not null,
  comanda_id bigint not null,
  caixa_id bigint not null,
  metodo text not null check (metodo in ('PIX', 'DINHEIRO', 'DEBITO', 'CREDITO')),
  valor_centavos integer not null check (valor_centavos > 0),
  valor_recebido_centavos integer,
  troco_centavos integer not null default 0 check (troco_centavos >= 0),
  registrado_por bigint not null,
  registrado_em timestamptz not null default now(),
  check (metodo = 'DINHEIRO' or (valor_recebido_centavos is null and troco_centavos = 0)),
  check (metodo <> 'DINHEIRO' or (valor_recebido_centavos is not null and troco_centavos = valor_recebido_centavos - valor_centavos)),
  foreign key (estabelecimento_id, comanda_id) references comandas (estabelecimento_id, id),
  foreign key (estabelecimento_id, caixa_id) references caixas (estabelecimento_id, id),
  foreign key (estabelecimento_id, registrado_por) references usuarios (estabelecimento_id, id)
);

create index pagamentos_comanda_idx on pagamentos (estabelecimento_id, comanda_id);
create index pagamentos_caixa_idx on pagamentos (estabelecimento_id, caixa_id);

create trigger caixas_atualizado_em before update on caixas
  for each row execute function atualizar_atualizado_em();
create trigger comandas_atualizado_em before update on comandas
  for each row execute function atualizar_atualizado_em();

alter table caixas enable row level security;
alter table comandas enable row level security;
alter table itens_comanda enable row level security;
alter table pagamentos enable row level security;

commit;