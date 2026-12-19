begin;

alter table estabelecimentos add column codigo text;

update estabelecimentos set codigo = 'teste' where nome = 'Quiosque Teste';
update estabelecimentos set codigo = 'loja' || id where codigo is null;

alter table estabelecimentos
  alter column codigo set not null,
  add check (codigo ~ '^[a-z0-9-]{3,30}$');

create unique index estabelecimentos_codigo_idx on estabelecimentos (codigo);
create unique index usuarios_nome_idx on usuarios (estabelecimento_id, lower(nome));

commit;