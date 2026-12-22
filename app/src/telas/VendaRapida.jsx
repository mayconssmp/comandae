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
      .then(setProdutos)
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
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Venda rápida"
        subtitulo="Ponto de venda"
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-3 py-4 pb-8 sm:px-5">
        {ultima && (
          <Aviso tipo="ok">
            Venda de {reais(ultima.total_centavos)} registrada
            {ultima.troco_centavos > 0 &&
              ` · Troco ${reais(ultima.troco_centavos)}`}
          </Aviso>
        )}

        {erro && <Aviso tipo="erro">{erro}</Aviso>}

        <section className="rounded-2xl border border-[#51463E] bg-[#38332F] p-4 text-[#F0E7DC]">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D4A47F]">
            Atendimento
          </p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Nova venda</h2>
              <p className="mt-1 text-sm text-[#C9BFB3]">
                Selecione os produtos para adicionar ao carrinho.
              </p>
            </div>
            <div className="shrink-0 rounded-xl bg-[#51463E] px-3 py-2 text-center">
              <p className="text-xs text-[#D4C2B0]">Itens</p>
              <p className="text-xl font-bold text-[#D4A47F]">
                {quantidadeTotal}
              </p>
            </div>
          </div>
        </section>

        <div className="relative">
          <input
            type="search"
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
            placeholder="Buscar produto..."
            aria-label="Buscar produto"
            className="h-12 w-full rounded-xl border border-[#B5A899] bg-[#E9E0D5] px-4 text-base text-[#38332F] outline-none placeholder:text-[#82766B] focus:border-[#A66C48] focus:ring-2 focus:ring-[#A66C48]/20"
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

        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
              Cardápio
            </p>
            <h2 className="text-lg font-bold text-[#38332F]">Produtos</h2>
          </div>
          <span className="rounded-lg bg-[#DFD2C4] px-3 py-1.5 text-xs font-semibold text-[#665D54]">
            {produtosFiltrados.length} encontrados
          </span>
        </div>

        {produtosFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-8 text-center">
            <p className="font-bold text-[#38332F]">
              Nenhum produto encontrado
            </p>
            <p className="mt-1 text-sm text-[#665D54]">
              Tente outro nome ou categoria.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {produtosFiltrados.map((p) => {
              const qtd = carrinho[p.id] ?? 0;

              return (
                <div
                  key={p.id}
                  className={`flex min-h-36 flex-col justify-between rounded-2xl border p-3 transition ${
                    qtd > 0
                      ? "border-[#895337] bg-[#DFD2C4] shadow-sm"
                      : "border-[#B5A899] bg-[#E9E0D5]"
                  } ${!p.disponivel ? "opacity-65" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => mudar(p, 1)}
                    disabled={!p.disponivel || enviando}
                    className="flex flex-1 flex-col items-start justify-between gap-3 text-left disabled:cursor-not-allowed"
                  >
                    <span className="line-clamp-2 text-sm font-bold leading-snug text-[#38332F]">
                      {p.nome}
                    </span>

                    <span className="text-lg font-bold text-[#895337]">
                      {reais(p.preco_centavos)}
                    </span>

                    {!p.disponivel && (
                      <span className="rounded-md bg-[#F1DFDA] px-2 py-1 text-xs font-semibold text-[#963F35]">
                        Indisponível
                      </span>
                    )}
                  </button>

                  {qtd > 0 && (
                    <div className="mt-3 flex items-center justify-between border-t border-[#B5A899] pt-2">
                      <button
                        type="button"
                        onClick={() => mudar(p, -1)}
                        disabled={enviando}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#38332F] text-xl font-bold text-[#F0E7DC] disabled:opacity-50"
                        aria-label={`Diminuir ${p.nome}`}
                      >
                        −
                      </button>

                      <span className="text-lg font-bold text-[#38332F]">
                        {qtd}
                      </span>

                      <button
                        type="button"
                        onClick={() => mudar(p, 1)}
                        disabled={enviando || !p.disponivel}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#38332F] text-xl font-bold text-[#F0E7DC] disabled:opacity-50"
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

      <footer className="sticky bottom-0 z-20 border-t border-[#B5A899] bg-[#C9BFB3]/95 p-3 shadow-[0_-8px_24px_rgba(56,51,47,0.12)] backdrop-blur sm:p-4">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
          {total === 0 ? (
            <p className="py-2 text-center text-sm font-medium text-[#665D54]">
              Selecione os produtos para iniciar uma venda.
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMostrarCarrinho((v) => !v);
                  setDinheiro(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#B5A899] bg-[#E9E0D5] p-3 text-left transition hover:bg-[#DFD2C4]"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#38332F]">
                    {quantidadeTotal} {quantidadeTotal === 1 ? "item" : "itens"}{" "}
                    no carrinho
                  </p>
                  <p className="text-xs text-[#665D54]">
                    {mostrarCarrinho ? "Ocultar produtos" : "Conferir produtos"}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xl font-bold text-[#895337]">
                    {reais(total)}
                  </span>
                  <span className="text-lg text-[#895337]">
                    {mostrarCarrinho ? "⌄" : "⌃"}
                  </span>
                </div>
              </button>

              {mostrarCarrinho && (
                <div className="max-h-48 space-y-3 overflow-y-auto rounded-xl border border-[#B5A899] bg-[#E9E0D5] p-3">
                  {linhas.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-[#38332F]">
                          {p.nome}
                        </p>
                        <p className="text-xs text-[#665D54]">
                          {carrinho[p.id]} × {reais(p.preco_centavos)}
                        </p>
                      </div>

                      <span className="shrink-0 font-bold text-[#895337]">
                        {reais(carrinho[p.id] * p.preco_centavos)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {!dinheiro ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#665D54]">
                        Total da venda
                      </p>
                      <p className="text-3xl font-bold tracking-tight text-[#38332F]">
                        {reais(total)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={limpar}
                      disabled={enviando}
                      className="rounded-lg px-3 py-2 text-sm font-bold text-[#895337] underline underline-offset-4 disabled:opacity-50"
                    >
                      Limpar venda
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                        {enviando ? "Aguarde..." : nome}
                      </Botao>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
                        Recebimento em dinheiro
                      </p>
                      <p className="text-2xl font-bold text-[#38332F]">
                        {reais(total)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDinheiro(false)}
                      disabled={enviando}
                      className="rounded-lg px-3 py-2 text-sm font-bold text-[#895337] underline underline-offset-4 disabled:opacity-50"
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
