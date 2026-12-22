import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import {
  Botao,
  Cartao,
  Aviso,
  Campo,
  Chip,
  Interruptor,
  Secao,
} from "../componentes/ui";
import { Confirmar } from "../componentes/modal";

const centavosParaTexto = (c) =>
  c == null ? "" : (c / 100).toFixed(2).replace(".", ",");

export default function Produtos({ aoVoltar }) {
  const [produtos, setProdutos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(null);
  const [editando, setEditando] = useState(null);
  const [emCategorias, setEmCategorias] = useState(false);
  const [novaCategoria, setNovaCategoria] = useState("");
  const [excluindo, setExcluindo] = useState(null);
  const [erro, setErro] = useState("");

  const ler = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([
        api("/admin/produtos"),
        api("/admin/categorias"),
      ]);
      setProdutos(p);
      setCategorias(c);
    } catch (e) {
      setErro(e.message);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    Promise.all([api("/admin/produtos"), api("/admin/categorias")])
      .then(([p, c]) => {
        if (!ativo) return;
        setProdutos(p);
        setCategorias(c);
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      });

    return () => {
      ativo = false;
    };
  }, []);

  async function chamar(fn) {
    setErro("");
    try {
      await fn();
      ler();
      return true;
    } catch (e) {
      setErro(e.message);
      return false;
    }
  }

  function novo() {
    const primeira = categorias.find((c) => c.ativa);
    if (!primeira) {
      setErro("Crie uma categoria antes de cadastrar produtos.");
      setEmCategorias(true);
      return;
    }
    setEditando(null);
    setErro("");
    setForm({
      nome: "",
      preco: "",
      custo: "",
      disponivel: true,
      categoria_id: String(primeira.id),
    });
  }

  function editar(p) {
    setEditando(p);
    setErro("");
    setForm({
      nome: p.nome,
      preco: centavosParaTexto(p.preco_centavos),
      custo: centavosParaTexto(p.custo_centavos),
      disponivel: p.disponivel,
      categoria_id: String(p.categoria_id),
    });
  }

  async function salvar() {
    const preco = paraCentavos(form.preco);
    const custo = form.custo.trim() ? paraCentavos(form.custo) : null;

    if (!form.nome.trim()) return setErro("Informe o nome.");
    if (!form.categoria_id) return setErro("Escolha uma categoria.");
    if (preco === null) return setErro("Preço inválido.");
    if (form.custo.trim() && custo === null) return setErro("Custo inválido.");

    const base = {
      nome: form.nome.trim(),
      categoria_id: Number(form.categoria_id),
      preco_centavos: preco,
      disponivel: form.disponivel,
    };

    const feito = await chamar(() =>
      editando
        ? api(`/admin/produtos/${editando.id}`, {
            metodo: "PATCH",
            corpo: { ...base, custo_centavos: custo },
          })
        : api("/admin/produtos", {
            metodo: "POST",
            corpo: {
              ...base,
              ...(custo !== null ? { custo_centavos: custo } : {}),
            },
          }),
    );

    if (feito) setForm(null);
  }

  const alternar = (p, campo) =>
    chamar(() =>
      api(`/admin/produtos/${p.id}`, {
        metodo: "PATCH",
        corpo: { [campo]: !p[campo] },
      }),
    );

  async function desativarOuReativar() {
    const feito = await alternar(editando, "ativo");
    if (feito) setForm(null);
  }

  async function excluir() {
    const alvo = excluindo;
    setExcluindo(null);

    const feito = await chamar(() =>
      api(
        alvo.tipo === "produto"
          ? `/admin/produtos/${alvo.id}`
          : `/admin/categorias/${alvo.id}`,
        { metodo: "DELETE" },
      ),
    );

    if (feito && alvo.tipo === "produto") setForm(null);
  }

  const modalExcluir = excluindo && (
    <Confirmar
      perigo
      rotuloConfirmar="Excluir"
      titulo={`Excluir “${excluindo.nome}”?`}
      texto={
        excluindo.tipo === "produto"
          ? "Não dá para desfazer. Produto que já foi vendido não pode ser excluído: desative-o."
          : "Não dá para desfazer. A categoria só pode ser excluída se não tiver nenhum produto."
      }
      aoConfirmar={excluir}
      aoCancelar={() => setExcluindo(null)}
    />
  );

  async function criarCategoria() {
    const feito = await chamar(() =>
      api("/admin/categorias", {
        metodo: "POST",
        corpo: { nome: novaCategoria.trim(), ordem: categorias.length + 1 },
      }),
    );

    if (feito) setNovaCategoria("");
  }

  if (form) {
    const preco = paraCentavos(form.preco);
    const custo = form.custo.trim() ? paraCentavos(form.custo) : null;
    const lucro =
      preco !== null && preco > 0 && custo !== null ? preco - custo : null;

    const opcoes = categorias.filter(
      (c) => c.ativa || String(c.id) === form.categoria_id,
    );

    return (
      <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
        <Cabecalho
          titulo={editando ? "Editar produto" : "Novo produto"}
          subtitulo="Informações do cardápio"
          aoVoltar={() => {
            setErro("");
            setForm(null);
          }}
        />

        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
          <div className="rounded-2xl bg-[#38332F] p-4 text-[#F0E7DC]">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D4A47F]">
              {editando ? "Atualização do cardápio" : "Novo cadastro"}
            </p>
            <h2 className="mt-1 text-lg font-bold">
              {editando ? "Dados do produto" : "Adicionar ao cardápio"}
            </h2>
            <p className="mt-1 text-sm text-[#C9BFB3]">
              Preencha as informações para manter seu cardápio atualizado.
            </p>
          </div>

          <Aviso>{erro}</Aviso>

          <Cartao className="flex flex-col gap-4 border border-[#B5A899] bg-[#E9E0D5]">
            <Campo
              rotulo="Nome do produto"
              placeholder="Ex.: Água de coco"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
            />

            <div className="flex flex-col gap-2">
              <span className="text-sm font-bold text-[#51463E]">
                Categoria
              </span>
              <div className="flex flex-wrap gap-2">
                {opcoes.map((c) => (
                  <Chip
                    key={c.id}
                    ativo={String(c.id) === form.categoria_id}
                    onClick={() =>
                      setForm({ ...form, categoria_id: String(c.id) })
                    }
                  >
                    {c.nome}
                  </Chip>
                ))}
              </div>
            </div>
          </Cartao>

          <Cartao className="flex flex-col gap-4 border border-[#B5A899] bg-[#E9E0D5]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
                Valores
              </p>
              <h2 className="mt-1 font-bold text-[#38332F]">Preço e custo</h2>
            </div>

            <div className="flex flex-col gap-3 min-[420px]:flex-row">
              <Campo
                rotulo="Preço de venda"
                prefixo="R$"
                classeRotulo="min-w-0 flex-1"
                inputMode="decimal"
                placeholder="0,00"
                value={form.preco}
                onChange={(e) => setForm({ ...form, preco: e.target.value })}
              />
              <Campo
                rotulo="Custo"
                prefixo="R$"
                classeRotulo="min-w-0 flex-1"
                inputMode="decimal"
                placeholder="Opcional"
                value={form.custo}
                onChange={(e) => setForm({ ...form, custo: e.target.value })}
              />
            </div>

            {lucro !== null && (
              <div
                className={`rounded-xl border p-3 ${
                  lucro < 0
                    ? "border-[#A34F43] bg-[#F1DFDA]"
                    : "border-[#B5A899] bg-[#DFD2C4]"
                }`}
              >
                <p className="text-xs font-semibold text-[#665D54]">
                  Resultado por unidade
                </p>
                <p
                  className={`mt-1 font-bold ${
                    lucro < 0 ? "text-[#963F35]" : "text-[#526344]"
                  }`}
                >
                  {lucro < 0 ? "Prejuízo" : "Lucro"} de {reais(Math.abs(lucro))}
                </p>
              </div>
            )}
          </Cartao>

          <Cartao className="flex items-center justify-between gap-4 border border-[#B5A899] bg-[#E9E0D5]">
            <div className="min-w-0">
              <p className="font-bold text-[#38332F]">Disponível para venda</p>
              <p className="mt-1 text-sm text-[#665D54]">
                Desligue quando o produto acabar.
              </p>
            </div>
            <Interruptor
              rotulo="Disponível para venda"
              ligado={form.disponivel}
              aoAlternar={() =>
                setForm({ ...form, disponivel: !form.disponivel })
              }
            />
          </Cartao>

          {editando && (
            <div className="mt-auto flex flex-col gap-2">
              <Botao
                variante="secundario"
                className="h-12! text-base"
                onClick={desativarOuReativar}
              >
                {editando.ativo ? "Desativar produto" : "Reativar produto"}
              </Botao>
              <Botao
                variante="perigo"
                className="h-12! text-base"
                onClick={() =>
                  setExcluindo({
                    tipo: "produto",
                    id: editando.id,
                    nome: editando.nome,
                  })
                }
              >
                Excluir produto
              </Botao>
            </div>
          )}
        </main>

        <footer className="sticky bottom-0 border-t border-[#B5A899] bg-[#C9BFB3]/95 p-4 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <Botao className="w-full" onClick={salvar}>
              Salvar produto
            </Botao>
          </div>
        </footer>

        {modalExcluir}
      </div>
    );
  }

  if (emCategorias) {
    return (
      <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
        <Cabecalho
          titulo="Categorias"
          subtitulo="Grupos do cardápio"
          aoVoltar={() => {
            setErro("");
            setEmCategorias(false);
          }}
        />

        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
          <div className="rounded-2xl bg-[#38332F] p-4 text-[#F0E7DC]">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D4A47F]">
              Organização
            </p>
            <h2 className="mt-1 text-lg font-bold">Categorias do cardápio</h2>
            <p className="mt-1 text-sm text-[#C9BFB3]">
              Organize os produtos em grupos para facilitar a operação.
            </p>
          </div>

          <Aviso>{erro}</Aviso>

          {categorias.length === 0 && (
            <Cartao className="border border-[#B5A899] bg-[#E9E0D5] text-sm text-[#665D54]">
              Nenhuma categoria ainda. Crie a primeira abaixo, por exemplo
              “Bebidas”.
            </Cartao>
          )}

          {categorias.map((c) => (
            <Cartao
              key={c.id}
              className="flex items-center gap-3 border border-[#B5A899] bg-[#E9E0D5]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#38332F] font-bold text-[#D4A47F]">
                {c.nome.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-[#38332F]">{c.nome}</p>
                <p className="mt-0.5 text-xs text-[#665D54]">
                  {c.ativa ? "Visível no cardápio" : "Escondida do cardápio"}
                </p>
              </div>

              <Interruptor
                rotulo={`Categoria ${c.nome} ativa`}
                ligado={c.ativa}
                aoAlternar={() =>
                  chamar(() =>
                    api(`/admin/categorias/${c.id}`, {
                      metodo: "PATCH",
                      corpo: { ativa: !c.ativa },
                    }),
                  )
                }
              />

              <button
                type="button"
                aria-label={`Excluir categoria ${c.nome}`}
                onClick={() =>
                  setExcluindo({
                    tipo: "categoria",
                    id: c.id,
                    nome: c.nome,
                  })
                }
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A34F43] bg-[#F1DFDA] text-[#963F35] transition hover:bg-[#EBD0C9]"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5" />
                </svg>
              </button>
            </Cartao>
          ))}
        </main>

        <footer className="sticky bottom-0 border-t border-[#B5A899] bg-[#C9BFB3]/95 p-4 backdrop-blur">
          <div className="mx-auto flex max-w-2xl items-end gap-2">
            <Campo
              rotulo="Nova categoria"
              classeRotulo="min-w-0 flex-1"
              placeholder="Ex.: Sobremesas"
              value={novaCategoria}
              onChange={(e) => setNovaCategoria(e.target.value)}
            />
            <Botao
              className="h-12! shrink-0 px-5 text-base"
              disabled={!novaCategoria.trim()}
              onClick={criarCategoria}
            >
              Criar
            </Botao>
          </div>
        </footer>

        {modalExcluir}
      </div>
    );
  }

  const grupos = categorias
    .map((c) => ({
      c,
      itens: produtos.filter((p) => p.categoria_id === c.id),
    }))
    .filter((g) => g.itens.length > 0);

  const totalAtivos = produtos.filter((p) => p.ativo).length;
  const totalDisponiveis = produtos.filter(
    (p) => p.ativo && p.disponivel,
  ).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Produtos"
        subtitulo="Cardápio e preços"
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        <section className="rounded-2xl border border-[#51463E] bg-[#38332F] p-4 text-[#F0E7DC]">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D4A47F]">
            Gestão do cardápio
          </p>
          <h2 className="mt-1 text-xl font-bold">Seus produtos</h2>
          <p className="mt-1 text-sm text-[#C9BFB3]">
            Gerencie preços, categorias e disponibilidade.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#51463E] p-3">
              <p className="text-xs text-[#D4C2B0]">Produtos ativos</p>
              <p className="mt-1 text-2xl font-bold">{totalAtivos}</p>
            </div>
            <div className="rounded-xl bg-[#51463E] p-3">
              <p className="text-xs text-[#D4C2B0]">Disponíveis agora</p>
              <p className="mt-1 text-2xl font-bold">{totalDisponiveis}</p>
            </div>
          </div>
        </section>

        <Aviso>{erro}</Aviso>

        {grupos.length === 0 && (
          <Cartao className="border border-[#B5A899] bg-[#E9E0D5] py-8 text-center">
            <p className="font-bold text-[#38332F]">Seu cardápio está vazio</p>
            <p className="mt-1 text-sm text-[#665D54]">
              Toque em “Novo produto” para começar.
            </p>
          </Cartao>
        )}

        {grupos.map(({ c, itens }) => (
          <section key={c.id} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 px-1">
              <Secao>
                {c.nome}
                {!c.ativa && " · escondida"}
              </Secao>
              <span className="rounded-lg bg-[#DFD2C4] px-2.5 py-1 text-xs font-semibold text-[#665D54]">
                {itens.length} {itens.length === 1 ? "produto" : "produtos"}
              </span>
            </div>

            <div className="grid gap-2">
              {itens.map((p) => (
                <Cartao
                  key={p.id}
                  className={`flex items-center gap-3 border border-[#B5A899] bg-[#E9E0D5] ${
                    p.ativo ? "" : "opacity-60"
                  }`}
                >
                  <button
                    onClick={() => editar(p)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate font-bold text-[#38332F]">
                      {p.nome}
                    </span>
                    <span className="mt-1 block text-sm font-semibold text-[#895337]">
                      {reais(p.preco_centavos)}
                    </span>
                    {!p.ativo ? (
                      <span className="mt-1 inline-block rounded-md bg-[#DFD2C4] px-2 py-0.5 text-xs font-medium text-[#665D54]">
                        Desativado
                      </span>
                    ) : !p.disponivel ? (
                      <span className="mt-1 inline-block rounded-md bg-[#F1DFDA] px-2 py-0.5 text-xs font-semibold text-[#963F35]">
                        Indisponível
                      </span>
                    ) : (
                      <span className="mt-1 inline-block rounded-md bg-[#E4E9DC] px-2 py-0.5 text-xs font-semibold text-[#526344]">
                        Disponível
                      </span>
                    )}
                  </button>

                  {p.ativo && (
                    <Interruptor
                      rotulo={`${p.nome} disponível`}
                      ligado={p.disponivel}
                      aoAlternar={() => alternar(p, "disponivel")}
                    />
                  )}

                  <button
                    type="button"
                    aria-label={`Editar ${p.nome}`}
                    onClick={() => editar(p)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B5A899] bg-[#DFD2C4] text-[#895337] transition hover:bg-[#D2C2B1]"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                    </svg>
                  </button>
                </Cartao>
              ))}
            </div>
          </section>
        ))}
      </main>

      <footer className="sticky bottom-0 border-t border-[#B5A899] bg-[#C9BFB3]/95 p-4 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl gap-2">
          <Botao
            variante="secundario"
            className="px-5"
            onClick={() => {
              setErro("");
              setEmCategorias(true);
            }}
          >
            Categorias
          </Botao>
          <Botao className="flex-1" onClick={novo}>
            Novo produto
          </Botao>
        </div>
      </footer>

      {modalExcluir}
    </div>
  );
}
