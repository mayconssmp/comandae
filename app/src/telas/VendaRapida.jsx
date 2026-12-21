import { useEffect, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { Aviso, Botao, Campo, Chip } from "../componentes/ui";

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
  const [carrinho, setCarrinho] = useState({});
  const [dinheiro, setDinheiro] = useState(false);
  const [outro, setOutro] = useState("");
  const [ultima, setUltima] = useState(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api("/produtos")
      .then((p) => {
        setProdutos(p);
        setCategoria(p[0]?.categoria ?? null);
      })
      .catch((e) => setErro(e.message));
  }, []);

  const categorias = [...new Set(produtos.map((p) => p.categoria))];
  const linhas = produtos.filter((p) => carrinho[p.id]);
  const total = linhas.reduce(
    (s, p) => s + carrinho[p.id] * p.preco_centavos,
    0,
  );
  const notas = NOTAS.filter((v) => v > total).slice(0, 3);

  function mudar(p, delta) {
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
  }

  async function finalizar(metodo, recebidoC) {
    if (enviando || total === 0) return;
    setErro("");
    const pagamento = { metodo, valor_centavos: total };
    if (metodo === "DINHEIRO") {
      if (recebidoC === null || recebidoC < total) {
        return setErro("Valor recebido menor que o total");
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
        subtitulo="Toque nos produtos e escolha como paga"
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-6">
        {ultima && (
          <Aviso tipo="ok">
            Venda de {reais(ultima.total_centavos)} registrada
            {ultima.troco_centavos > 0 &&
              ` · TROCO ${reais(ultima.troco_centavos)}`}
          </Aviso>
        )}

        <div className="flex gap-2 overflow-x-auto">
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

        {produtos
          .filter((p) => p.categoria === categoria)
          .map((p) => {
            const qtd = carrinho[p.id] ?? 0;
            return (
              <div key={p.id} className="flex items-stretch gap-2">
                <button
                  onClick={() => mudar(p, 1)}
                  disabled={!p.disponivel}
                  className={`flex flex-1 items-center justify-between rounded-2xl border p-4 text-left disabled:opacity-50 ${
                    qtd > 0
                      ? "border-laranja-escuro bg-laranja"
                      : "border-borda bg-bege"
                  }`}
                >
                  <span className="font-bold">
                    {p.nome}
                    {!p.disponivel && " · Acabou"}
                  </span>
                  <span className="font-bold">{reais(p.preco_centavos)}</span>
                </button>
                {qtd > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="min-w-8 text-center text-xl font-bold">
                      {qtd}
                    </span>
                    <Chip
                      className="h-12 w-12 px-0"
                      aria-label="Diminuir"
                      onClick={() => mudar(p, -1)}
                    >
                      −
                    </Chip>
                  </div>
                )}
              </div>
            );
          })}
      </main>

      <footer className="sticky bottom-0 flex flex-col gap-2 border-t-2 border-bege bg-creme p-4">
        <Aviso>{erro}</Aviso>

        {total === 0 ? (
          <p className="py-2 text-center text-sm">
            Toque nos produtos para começar a venda.
          </p>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm">Total</p>
                <p className="text-3xl font-bold">{reais(total)}</p>
              </div>
              <button onClick={limpar} className="text-sm font-bold underline">
                Limpar
              </button>
            </div>

            {!dinheiro ? (
              <div className="grid grid-cols-4 gap-2">
                {METODOS.map(([k, nome]) => (
                  <Botao
                    key={k}
                    disabled={enviando}
                    className="h-14 px-0 text-base"
                    variante={k === "PIX" ? "primario" : "secundario"}
                    onClick={() =>
                      k === "DINHEIRO" ? setDinheiro(true) : finalizar(k)
                    }
                  >
                    {nome}
                  </Botao>
                ))}
              </div>
            ) : (
              <>
                <p className="text-sm font-bold">
                  Dinheiro: quanto o cliente deu?
                </p>
                <div className="grid grid-cols-4 gap-2">
                  <Botao
                    disabled={enviando}
                    className="h-14 px-0 text-base"
                    onClick={() => finalizar("DINHEIRO", total)}
                  >
                    Exato
                  </Botao>
                  {notas.map((v) => (
                    <Botao
                      key={v}
                      disabled={enviando}
                      variante="secundario"
                      className="h-14 px-0 text-base"
                      onClick={() => finalizar("DINHEIRO", v)}
                    >
                      {reais(v).replace(",00", "")}
                    </Botao>
                  ))}
                </div>
                <div className="flex items-end gap-2">
                  <Campo
                    rotulo="Outro valor"
                    inputMode="decimal"
                    value={outro}
                    onChange={(e) => setOutro(e.target.value)}
                  />
                  <Botao
                    variante="secundario"
                    className="h-12 px-4 text-base"
                    disabled={enviando || !outro.trim()}
                    onClick={() => finalizar("DINHEIRO", paraCentavos(outro))}
                  >
                    OK
                  </Botao>
                </div>
                <button
                  onClick={() => setDinheiro(false)}
                  className="self-start text-sm font-bold underline"
                >
                  Voltar
                </button>
              </>
            )}
          </>
        )}
      </footer>
    </div>
  );
}
