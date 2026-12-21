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

  // Carregamento inicial sem chamar setState diretamente no efeito.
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
    if (!form.nome.trim()) return setErro("informe o nome");
    if (!form.categoria_id) return setErro("escolha uma categoria");
    if (preco === null) return setErro("preço inválido");
    if (form.custo.trim() && custo === null) return setErro("custo inválido");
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

  /* ---------- Tela: novo / editar produto ---------- */
  if (form) {
    const preco = paraCentavos(form.preco);
    const custo = form.custo.trim() ? paraCentavos(form.custo) : null;
    const lucro =
      preco !== null && preco > 0 && custo !== null ? preco - custo : null;
    const opcoes = categorias.filter(
      (c) => c.ativa || String(c.id) === form.categoria_id,
    );

    return (
      <div className="flex min-h-screen flex-col bg-creme text-marrom">
        <Cabecalho
          titulo={editando ? "Editar produto" : "Novo produto"}
          aoVoltar={() => {
            setErro("");
            setForm(null);
          }}
        />
        <main className="flex flex-1 flex-col gap-5 p-6">
          <Aviso>{erro}</Aviso>

          <Campo
            rotulo="Nome do produto"
            placeholder="Ex.: Água de coco"
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
          />

          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold">Categoria</span>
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

          <div className="flex flex-col gap-2">
            <div className="flex gap-3">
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
                placeholder="opcional"
                value={form.custo}
                onChange={(e) => setForm({ ...form, custo: e.target.value })}
              />
            </div>
            {lucro !== null && (
              <p
                className={`text-sm font-semibold ${lucro < 0 ? "text-perigo" : "text-suave"}`}
              >
                {lucro < 0 ? "Prejuízo" : "Lucro"} de {reais(Math.abs(lucro))}{" "}
                por unidade
              </p>
            )}
          </div>

          <Cartao className="flex items-center justify-between gap-4">
            <div>
              <p className="font-bold">Disponível para venda</p>
              <p className="text-sm text-suave">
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
        <footer className="border-t-2 border-bege p-4">
          <Botao className="w-full" onClick={salvar}>
            Salvar produto
          </Botao>
        </footer>
        {modalExcluir}
      </div>
    );
  }

  /* ---------- Tela: categorias ---------- */
  if (emCategorias) {
    return (
      <div className="flex min-h-screen flex-col bg-creme text-marrom">
        <Cabecalho
          titulo="Categorias"
          subtitulo="Grupos do cardápio"
          aoVoltar={() => {
            setErro("");
            setEmCategorias(false);
          }}
        />
        <main className="flex flex-1 flex-col gap-3 p-6">
          <Aviso>{erro}</Aviso>

          {categorias.length === 0 && (
            <p className="text-sm text-suave">
              Nenhuma categoria ainda. Crie a primeira abaixo, por exemplo
              “Bebidas”.
            </p>
          )}

          {categorias.map((c) => (
            <Cartao key={c.id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold leading-tight">{c.nome}</p>
                <p className="text-sm text-suave">
                  {c.ativa ? "No cardápio" : "Escondida do cardápio"}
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
                  setExcluindo({ tipo: "categoria", id: c.id, nome: c.nome })
                }
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-perigo bg-creme text-perigo"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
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
        <footer className="flex items-end gap-2 border-t-2 border-bege p-4">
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
        </footer>
        {modalExcluir}
      </div>
    );
  }

  /* ---------- Tela: lista de produtos ---------- */
  const grupos = categorias
    .map((c) => ({ c, itens: produtos.filter((p) => p.categoria_id === c.id) }))
    .filter((g) => g.itens.length > 0);

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Produtos"
        subtitulo="Cardápio e preços"
        aoVoltar={aoVoltar}
      />
      <main className="flex flex-1 flex-col gap-3 p-6">
        <Aviso>{erro}</Aviso>

        {grupos.length === 0 && (
          <p className="text-sm text-suave">
            Nenhum produto cadastrado. Toque em “Novo produto” para começar.
          </p>
        )}

        {grupos.map(({ c, itens }) => (
          <section key={c.id} className="flex flex-col gap-2">
            <Secao>
              {c.nome}
              {!c.ativa && " · escondida"}
            </Secao>
            {itens.map((p) => (
              <Cartao
                key={p.id}
                className={`flex items-center gap-3 ${p.ativo ? "" : "opacity-60"}`}
              >
                <button
                  onClick={() => editar(p)}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block text-lg font-bold leading-tight">
                    {p.nome}
                  </span>
                  <span className="text-sm text-suave">
                    {reais(p.preco_centavos)}
                    {!p.ativo
                      ? " · desativado"
                      : !p.disponivel && (
                          <b className="text-perigo"> · acabou</b>
                        )}
                  </span>
                </button>
                {p.ativo && (
                  <Interruptor
                    rotulo={`${p.nome} disponível`}
                    ligado={p.disponivel}
                    aoAlternar={() => alternar(p, "disponivel")}
                  />
                )}
              </Cartao>
            ))}
          </section>
        ))}
      </main>
      <footer className="flex gap-2 border-t-2 border-bege p-4">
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
      </footer>
    </div>
  );
}
