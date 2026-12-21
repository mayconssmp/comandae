import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { Aviso, Botao, Chip, Campo } from "../componentes/ui";

const METODOS = [
  ["PIX", "PIX"],
  ["DINHEIRO", "Dinheiro"],
  ["DEBITO", "Débito"],
  ["CREDITO", "Crédito"],
];

const NOTAS = [500, 1000, 2000, 5000, 10000, 20000];

export default function VendaRapida({ aoVoltar }) {
  const [produtos, setProdutos] = useState([]);
  const [categoria, setCategoria] = useState(null);
  const [pesquisa, setPesquisa] = useState("");
  const [carrinho, setCarrinho] = useState({});
  const [mostrarCarrinho, setMostrarCarrinho] = useState(false);
  const [dinheiro, setDinheiro] = useState(false);
  const [outro, setOutro] = useState("");
  const [ultima, setUltima] = useState(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api("/produtos")
      .then((p) => {
        setProdutos(p);
      })
      .catch((e) => setErro(e.message));
  }, []);

  const categorias = useMemo(
    () => [...new Set(produtos.map((p) => p.categoria).filter(Boolean))],
    [produtos],
  );

  const linhas = useMemo(
    () => produtos.filter((p) => carrinho[p.id]),
    [produtos, carrinho],
  );

  const total = linhas.reduce(
    (s, p) => s + carrinho[p.id] * p.preco_centavos,
    0,
  );

  const quantidadeTotal = linhas.reduce((s, p) => s + carrinho[p.id], 0);

  const produtosFiltrados = useMemo(() => {
    const termo = pesquisa.trim().toLocaleLowerCase("pt-BR");

    return produtos.filter((p) => {
      const correspondeCategoria =
        categoria === null || p.categoria === categoria;

      const correspondePesquisa =
        !termo || p.nome.toLocaleLowerCase("pt-BR").includes(termo);

      return correspondeCategoria && correspondePesquisa;
    });
  }, [produtos, categoria, pesquisa]);

  const notas = NOTAS.filter((v) => v > total).slice(0, 3);

  function mudar(p, delta) {
    if (!p.disponivel || enviando) return;

    setUltima(null);
    setErro("");

    setCarrinho((c) => {
      const n = Math.min(99, (c[p.id] ?? 0) + delta);
      const novo = { ...c };

      if (n <= 0) delete novo[p.id];
      else novo[p.id] = n;

      return novo;
    });
  }

  function limpar() {
    setCarrinho({});
    setDinheiro(false);
    setOutro("");
    setMostrarCarrinho(false);
  }

  async function finalizar(metodo, recebidoC) {
    if (enviando || total <= 0) return;

    setErro("");

    const pagamento = {
      metodo,
      valor_centavos: total,
    };

    if (metodo === "DINHEIRO") {
      if (recebidoC === null || recebidoC === undefined || recebidoC < total) {
        return setErro("Valor recebido menor que o total.");
      }

      pagamento.valor_recebido_centavos = recebidoC;
    }

    setEnviando(true);

    try {
      const resp = await api("/venda-rapida", {
        metodo: "POST",
        corpo: {
          itens: linhas.map((p) => ({
            produto_id: Number(p.id),
            quantidade: carrinho[p.id],
          })),
          pagamentos: [pagamento],
        },
      });

      setUltima(resp);
      limpar();
      setPesquisa("");
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Venda rápida"
        subtitulo="Adicione os produtos e receba o pagamento"
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-3 pb-6 sm:p-5">
        {ultima && (
          <Aviso tipo="ok">
            Venda de {reais(ultima.total_centavos)} registrada
            {ultima.troco_centavos > 0 &&
              ` · Troco ${reais(ultima.troco_centavos)}`}
          </Aviso>
        )}

        {erro && <Aviso tipo="erro">{erro}</Aviso>}

        <div className="relative">
          <input
            type="search"
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
            placeholder="Buscar produto..."
            className="h-12 w-full rounded-xl border border-borda bg-bege px-4 text-base text-marrom outline-none focus:border-laranja-escuro"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip ativo={categoria === null} onClick={() => setCategoria(null)}>
            Todos
          </Chip>

          {categorias.map((c) => (
            <Chip
              key={c}
              ativo={categoria === c}
              onClick={() => setCategoria(c)}
            >
              {c}
            </Chip>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <h2 className="font-bold">Produtos</h2>

          <span className="text-sm opacity-70">
            {produtosFiltrados.length} encontrados
          </span>
        </div>

        {produtosFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-borda bg-bege p-8 text-center">
            <p className="font-bold">Nenhum produto encontrado</p>
            <p className="mt-1 text-sm opacity-70">
              Tente outro nome ou categoria.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {produtosFiltrados.map((p) => {
              const qtd = carrinho[p.id] ?? 0;

              return (
                <div
                  key={p.id}
                  className={`flex min-h-32 flex-col justify-between rounded-2xl border p-3 ${
                    qtd > 0
                      ? "border-laranja-escuro bg-laranja"
                      : "border-borda bg-bege"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => mudar(p, 1)}
                    disabled={!p.disponivel || enviando}
                    className="flex flex-1 flex-col items-start justify-between gap-3 text-left disabled:opacity-50"
                  >
                    <span className="line-clamp-2 font-bold">{p.nome}</span>

                    <span className="text-lg font-bold">
                      {reais(p.preco_centavos)}
                    </span>

                    {!p.disponivel && (
                      <span className="text-xs font-bold">Indisponível</span>
                    )}
                  </button>

                  {qtd > 0 && (
                    <div className="mt-3 flex items-center justify-between border-t border-marrom/20 pt-2">
                      <button
                        type="button"
                        onClick={() => mudar(p, -1)}
                        disabled={enviando}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-creme text-lg font-bold disabled:opacity-50"
                        aria-label={`Diminuir ${p.nome}`}
                      >
                        −
                      </button>

                      <span className="text-lg font-bold">{qtd}</span>

                      <button
                        type="button"
                        onClick={() => mudar(p, 1)}
                        disabled={enviando || !p.disponivel}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-creme text-lg font-bold disabled:opacity-50"
                        aria-label={`Aumentar ${p.nome}`}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="sticky bottom-0 z-20 border-t-2 border-bege bg-creme p-3 shadow-lg sm:p-4">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
          {total === 0 ? (
            <p className="py-2 text-center text-sm">
              Toque nos produtos para começar a venda.
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMostrarCarrinho((v) => !v);
                  setDinheiro(false);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-borda bg-bege p-3 text-left"
              >
                <div>
                  <p className="font-bold">
                    {quantidadeTotal} {quantidadeTotal === 1 ? "item" : "itens"}
                    no carrinho
                  </p>

                  <p className="text-sm opacity-70">
                    {mostrarCarrinho ? "Ocultar produtos" : "Ver produtos"}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xl font-bold">{reais(total)}</span>

                  <span className="text-lg">{mostrarCarrinho ? "⌄" : "⌃"}</span>
                </div>
              </button>

              {mostrarCarrinho && (
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-borda bg-bege p-3">
                  {linhas.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{p.nome}</p>
                        <p className="opacity-70">
                          {carrinho[p.id]} × {reais(p.preco_centavos)}
                        </p>
                      </div>

                      <span className="font-bold">
                        {reais(carrinho[p.id] * p.preco_centavos)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {!dinheiro ? (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm">Total da venda</p>
                      <p className="text-3xl font-bold">{reais(total)}</p>
                    </div>

                    <button
                      type="button"
                      onClick={limpar}
                      disabled={enviando}
                      className="text-sm font-bold underline disabled:opacity-50"
                    >
                      Limpar venda
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {METODOS.map(([k, nome]) => (
                      <Botao
                        key={k}
                        disabled={enviando}
                        className="h-12 px-1 text-sm sm:h-14 sm:text-base"
                        variante={k === "PIX" ? "primario" : "secundario"}
                        onClick={() =>
                          k === "DINHEIRO" ? setDinheiro(true) : finalizar(k)
                        }
                      >
                        {enviando ? "..." : nome}
                      </Botao>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold">Pagamento em dinheiro</p>
                      <p className="text-2xl font-bold">{reais(total)}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDinheiro(false)}
                      className="text-sm font-bold underline"
                    >
                      Voltar
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Botao
                      disabled={enviando}
                      className="h-12 text-base"
                      onClick={() => finalizar("DINHEIRO", total)}
                    >
                      Valor exato
                    </Botao>

                    {notas.map((v) => (
                      <Botao
                        key={v}
                        disabled={enviando}
                        variante="secundario"
                        className="h-12 text-base"
                        onClick={() => finalizar("DINHEIRO", v)}
                      >
                        {reais(v).replace(",00", "")}
                      </Botao>
                    ))}
                  </div>

                  <div className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      <Campo
                        rotulo="Outro valor recebido"
                        inputMode="decimal"
                        value={outro}
                        onChange={(e) => setOutro(e.target.value)}
                      />
                    </div>

                    <Botao
                      variante="secundario"
                      className="h-12 px-5"
                      disabled={enviando || !outro.trim()}
                      onClick={() => finalizar("DINHEIRO", paraCentavos(outro))}
                    >
                      Confirmar
                    </Botao>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
