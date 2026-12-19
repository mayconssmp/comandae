import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { Botao, Cartao, Aviso, Campo, Chip, Secao } from "../componentes/ui";

const centavosParaTexto = (c) =>
  c == null ? "" : (c / 100).toFixed(2).replace(".", ",");

export default function Produtos({ aoVoltar }) {
  const [produtos, setProdutos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [novaCategoria, setNovaCategoria] = useState("");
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
    ler();
  }, [ler]);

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
    setEditandoId(null);
    setErro("");
    setForm({
      nome: "",
      preco: "",
      custo: "",
      disponivel: true,
      categoria_id: String(categorias.find((c) => c.ativa)?.id ?? ""),
    });
  }

  function editar(p) {
    setEditandoId(p.id);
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
    if (!form.categoria_id) return setErro("crie uma categoria primeiro");
    if (preco === null) return setErro("preço inválido");
    if (form.custo.trim() && custo === null) return setErro("custo inválido");
    const base = {
      nome: form.nome.trim(),
      categoria_id: Number(form.categoria_id),
      preco_centavos: preco,
      disponivel: form.disponivel,
    };
    const feito = await chamar(() =>
      editandoId
        ? api(`/admin/produtos/${editandoId}`, {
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

  if (form) {
    return (
      <div className="flex min-h-screen flex-col bg-creme text-marrom">
        <Cabecalho
          titulo={editandoId ? "Editar produto" : "Novo produto"}
          aoVoltar={() => setForm(null)}
        />
        <main className="flex flex-1 flex-col gap-3 p-6">
          <Aviso>{erro}</Aviso>
          <Campo
            rotulo="Nome"
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
          />
          <label className="flex flex-col gap-1 text-sm font-bold">
            Categoria
            <select
              value={form.categoria_id}
              onChange={(e) =>
                setForm({ ...form, categoria_id: e.target.value })
              }
              className="h-12 rounded-xl border-2 border-marrom bg-white px-3 text-base font-semibold"
            >
              {categorias
                .filter((c) => c.ativa || String(c.id) === form.categoria_id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
            </select>
          </label>
          <div className="flex gap-3">
            <Campo
              rotulo="Preço de venda"
              inputMode="decimal"
              value={form.preco}
              onChange={(e) => setForm({ ...form, preco: e.target.value })}
            />
            <Campo
              rotulo="Custo (opcional)"
              inputMode="decimal"
              value={form.custo}
              onChange={(e) => setForm({ ...form, custo: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">Disponível para venda</span>
            <div className="flex gap-2">
              <Chip
                ativo={form.disponivel}
                onClick={() => setForm({ ...form, disponivel: true })}
              >
                Sim
              </Chip>
              <Chip
                ativo={!form.disponivel}
                onClick={() => setForm({ ...form, disponivel: false })}
              >
                Não
              </Chip>
            </div>
          </div>
          <Botao className="mt-auto" onClick={salvar}>
            Salvar produto
          </Botao>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Produtos"
        subtitulo="Cardápio e preços"
        aoVoltar={aoVoltar}
      />
      <main className="flex flex-1 flex-col gap-3 p-6">
        <Aviso>{erro}</Aviso>
        {categorias.map((c) => {
          const itens = produtos.filter((p) => p.categoria_id === c.id);
          return (
            <section key={c.id} className="flex flex-col gap-2">
              <Secao>
                {c.nome}
                {!c.ativa && " · inativa"}
              </Secao>
              {itens.length === 0 && (
                <p className="text-sm text-suave">Nenhum produto.</p>
              )}
              {itens.map((p) => (
                <Cartao key={p.id} className={p.ativo ? "" : "opacity-60"}>
                  <button
                    onClick={() => editar(p)}
                    className="flex w-full justify-between text-left font-bold"
                  >
                    <span>
                      {p.nome}
                      {!p.ativo && " · desativado"}
                    </span>
                    <span>{reais(p.preco_centavos)}</span>
                  </button>
                  <div className="mt-2 flex gap-2">
                    <Chip
                      ativo={!p.disponivel}
                      className="h-9 flex-1 text-sm"
                      onClick={() => alternar(p, "disponivel")}
                    >
                      {p.disponivel ? "Marcar como acabou" : "Acabou · voltar"}
                    </Chip>
                    <Chip
                      className="h-9 flex-1 text-sm"
                      onClick={() => alternar(p, "ativo")}
                    >
                      {p.ativo ? "Desativar" : "Reativar"}
                    </Chip>
                  </div>
                </Cartao>
              ))}
              <Chip
                className="h-9 self-start text-sm"
                onClick={() =>
                  chamar(() =>
                    api(`/admin/categorias/${c.id}`, {
                      metodo: "PATCH",
                      corpo: { ativa: !c.ativa },
                    }),
                  )
                }
              >
                {c.ativa ? "Desativar categoria" : "Reativar categoria"}
              </Chip>
            </section>
          );
        })}

        <Secao>Nova categoria</Secao>
        <div className="flex gap-2">
          <Campo
            rotulo=""
            aria-label="Nome da categoria"
            value={novaCategoria}
            placeholder="Ex.: Sobremesas"
            onChange={(e) => setNovaCategoria(e.target.value)}
          />
          <Botao
            variante="secundario"
            className="h-12 self-end text-base"
            disabled={!novaCategoria.trim()}
            onClick={async () => {
              const feito = await chamar(() =>
                api("/admin/categorias", {
                  metodo: "POST",
                  corpo: {
                    nome: novaCategoria.trim(),
                    ordem: categorias.length + 1,
                  },
                }),
              );
              if (feito) setNovaCategoria("");
            }}
          >
            Criar
          </Botao>
        </div>
      </main>
      <footer className="border-t-2 border-bege p-4">
        <Botao className="w-full" onClick={novo}>
          Novo produto
        </Botao>
      </footer>
    </div>
  );
}
