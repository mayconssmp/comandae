import { useEffect, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { Botao, Aviso, Campo, Chip } from "../componentes/ui";

const METODOS = [
  ["PIX", "PIX"],
  ["DINHEIRO", "Dinheiro"],
  ["DEBITO", "Débito"],
  ["CREDITO", "Crédito"],
];

export default function VendaRapida({ aoVoltar }) {
  const [produtos, setProdutos] = useState([]);
  const [categoria, setCategoria] = useState(null);
  const [carrinho, setCarrinho] = useState({});
  const [pagando, setPagando] = useState(false);
  const [metodo, setMetodo] = useState("PIX");
  const [recebido, setRecebido] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);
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
  const recebidoC = recebido.trim() ? paraCentavos(recebido) : total;
  const troco =
    metodo === "DINHEIRO" && recebidoC !== null
      ? Math.max(0, recebidoC - total)
      : 0;

  function mudar(p, delta) {
    setCarrinho((c) => {
      const n = Math.min(99, (c[p.id] ?? 0) + delta);
      const novo = { ...c };
      if (n <= 0) delete novo[p.id];
      else novo[p.id] = n;
      return novo;
    });
  }

  function nova() {
    setCarrinho({});
    setPagando(false);
    setRecebido("");
    setMetodo("PIX");
    setResultado(null);
    setErro("");
  }

  async function concluir() {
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
      setResultado(
        await api("/venda-rapida", {
          metodo: "POST",
          corpo: {
            itens: linhas.map((p) => ({
              produto_id: Number(p.id),
              quantidade: carrinho[p.id],
            })),
            pagamentos: [pagamento],
          },
        }),
      );
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  if (resultado) {
    return (
      <div className="flex min-h-screen flex-col bg-creme text-marrom">
        <Cabecalho
          titulo="Venda concluída"
          subtitulo={reais(resultado.total_centavos)}
        />
        <main className="flex flex-1 flex-col gap-3 p-6">
          <Aviso tipo="ok">Venda registrada no caixa.</Aviso>
          {resultado.troco_centavos > 0 && (
            <p className="text-2xl font-bold">
              Troco: {reais(resultado.troco_centavos)}
            </p>
          )}
        </main>
        <footer className="sticky bottom-0 flex flex-col gap-2 border-t-2 border-bege bg-creme p-4">
          <Botao className="w-full" onClick={nova}>
            Nova venda
          </Botao>
          <Botao
            variante="secundario"
            className="h-12 w-full text-base"
            onClick={aoVoltar}
          >
            Voltar ao início
          </Botao>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Venda rápida"
        subtitulo="Balcão, pago na hora"
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-6">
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
          .map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-2xl border border-borda bg-bege p-3"
            >
              <div>
                <p className="font-bold">
                  {p.nome}
                  {!p.disponivel && " · Acabou"}
                </p>
                <p className="text-sm">{reais(p.preco_centavos)}</p>
              </div>
              {carrinho[p.id] ? (
                <div className="flex items-center gap-3">
                  <Chip
                    className="h-11 w-11 px-0"
                    onClick={() => mudar(p, -1)}
                    aria-label="Diminuir"
                  >
                    −
                  </Chip>
                  <span className="w-6 text-center text-lg font-bold">
                    {carrinho[p.id]}
                  </span>
                  <Chip
                    className="h-11 w-11 px-0"
                    onClick={() => mudar(p, 1)}
                    aria-label="Aumentar"
                  >
                    +
                  </Chip>
                </div>
              ) : (
                <Chip
                  disabled={!p.disponivel}
                  className="h-11 w-11 px-0"
                  onClick={() => mudar(p, 1)}
                  aria-label="Adicionar"
                >
                  +
                </Chip>
              )}
            </div>
          ))}
      </main>

      <footer className="sticky bottom-0 flex flex-col gap-2 border-t-2 border-bege bg-creme p-4">
        <Aviso>{erro}</Aviso>
        {pagando && (
          <>
            <div className="grid grid-cols-4 gap-2">
              {METODOS.map(([k, nome]) => (
                <Chip
                  key={k}
                  ativo={metodo === k}
                  className="px-0 text-sm"
                  onClick={() => setMetodo(k)}
                >
                  {nome}
                </Chip>
              ))}
            </div>
            {metodo === "DINHEIRO" && (
              <>
                <Campo
                  rotulo="Recebido em dinheiro"
                  inputMode="decimal"
                  value={recebido}
                  placeholder={`vazio = ${reais(total)}`}
                  onChange={(e) => setRecebido(e.target.value)}
                />
                {troco > 0 && (
                  <p className="font-bold">Troco: {reais(troco)}</p>
                )}
              </>
            )}
            <div className="flex gap-2">
              <Botao
                variante="secundario"
                className="flex-1"
                onClick={() => setPagando(false)}
              >
                Voltar
              </Botao>
              <Botao className="flex-1" disabled={enviando} onClick={concluir}>
                Concluir
              </Botao>
            </div>
          </>
        )}
        {!pagando && (
          <Botao
            className="w-full"
            disabled={total === 0}
            onClick={() => setPagando(true)}
          >
            Cobrar {reais(total)}
          </Botao>
        )}
      </footer>
    </div>
  );
}
