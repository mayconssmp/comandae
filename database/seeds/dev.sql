begin;

insert into estabelecimentos (nome, cabecalho_cupom, rodape_cupom)
select 'Quiosque Teste', 'QUIOSQUE TESTE', 'Documento sem valor fiscal'
where not exists (
  select 1 from estabelecimentos where nome = 'Quiosque Teste'
);

insert into categorias (estabelecimento_id, nome, ordem)
select e.id, c.nome, c.ordem
from estabelecimentos e
cross join (values ('Bebidas', 1), ('Lanches', 2), ('Porções', 3)) as c (nome, ordem)
where e.nome = 'Quiosque Teste'
on conflict (estabelecimento_id, nome) do nothing;

insert into produtos (estabelecimento_id, categoria_id, nome, preco_centavos, custo_centavos)
select c.estabelecimento_id, c.id, p.nome, p.preco, p.custo
from categorias c
join estabelecimentos e on e.id = c.estabelecimento_id
join (values
  ('Bebidas', 'Cerveja long neck', 900, 500),
  ('Bebidas', 'Refrigerante lata', 600, 300),
  ('Lanches', 'X-Burger', 1800, 750),
  ('Porções', 'Porção de fritas', 2200, 800),
  ('Porções', 'Porção de calabresa', 3200, 1400)
) as p (categoria, nome, preco, custo) on p.categoria = c.nome
where e.nome = 'Quiosque Teste'
on conflict (estabelecimento_id, nome) do nothing;

insert into usuarios (estabelecimento_id, nome, nivel_acesso)
select e.id, 'Dono', 'ADMIN'
from estabelecimentos e
where e.nome = 'Quiosque Teste'
  and not exists (
    select 1 from usuarios u
    where u.estabelecimento_id = e.id and u.nome = 'Dono'
  );

commit;