import { useEffect, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";

const METODOS = [
  ["PIX", "PIX"],
  ["DINHEIRO", "Dinheiro"],
  ["DEBITO", "Débito"],
  ["CREDITO", "Crédito"],
];

const nomeMetodo = (m) => METODOS.find(([k]) => k === m)[1];

export default function FecharConta({ id, aoVoltar, aoConcluir }) {
  const [comanda, setComanda] = useState(null);
  const [desconto, setDesconto] = useState("");
  const [pagamentos, setPagamentos] = useState([]);
  const [metodo, setMetodo] = useState("PIX");
  const [valor, setValor] = useState("");
  const [recebido, setRecebido] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api(`/comandas/${id}`)
      .then(setComanda)
      .catch((e) => setErro(e.message));
  }, [id]);

  if (resultado) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden bg-creme text-marrom">
        <Cabecalho
          titulo="Conta fechada"
          subtitulo={reais(resultado.total_centavos)}
        />

        <main className="flex flex-1 items-center justify-center px-6 pb-20">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-lg">
            <div className="mb-4 text-5xl">✓</div>
            <p className="rounded-xl bg-green-100 p-4 text-lg font-bold text-green-900">
              Pagamento registrado.
            </p>

            {resultado.troco_centavos > 0 && (
              <p className="mt-4 text-xl font-bold">
                Troco: {reais(resultado.troco_centavos)}
              </p>
            )}
          </div>
        </main>

        <div className="shrink-0 p-4">
          <button
            onClick={aoConcluir}
            className="h-14 w-full rounded-2xl bg-laranja text-lg font-bold"
          >
            Voltar às comandas
          </button>
        </div>
      </div>
    );
  }

  if (!comanda) return <p className="p-6">{erro || "Carregando..."}</p>;

  const descontoC = paraCentavos(desconto) ?? 0;
  const total = Math.max(0, comanda.total_centavos - descontoC);
  const pago = pagamentos.reduce((a, p) => a + p.valor_centavos, 0);
  const falta = total - pago;

  function adicionar() {
    setErro("");
    const valorC = valor.trim() ? paraCentavos(valor) : falta;
    if (!valorC || valorC <= 0) return setErro("informe um valor válido");
    if (valorC > falta) return setErro("o valor é maior do que falta pagar");

    const p = { metodo, valor_centavos: valorC };

    if (metodo === "DINHEIRO") {
      const recebidoC = recebido.trim() ? paraCentavos(recebido) : valorC;
      if (recebidoC === null || recebidoC < valorC)
        return setErro("valor recebido menor que o valor pago");
      p.valor_recebido_centavos = recebidoC;
    }

    setPagamentos([...pagamentos, p]);
    setValor("");
    setRecebido("");
  }

  async function concluir() {
    setErro("");
    setEnviando(true);

    try {
      const r = await api(`/comandas/${id}/fechar`, {
        metodo: "POST",
        corpo: {
          ...(descontoC > 0 ? { desconto_centavos: descontoC } : {}),
          pagamentos,
        },
      });
      setResultado(r);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  const campo =
    "h-12 w-full rounded-xl border-2 border-marrom bg-white px-3 font-semibold";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-creme text-marrom">
      <Cabecalho
        titulo="Fechar conta"
        subtitulo={comanda.identificador}
        aoVoltar={aoVoltar}
      />

      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6 pb-4">
        {erro && (
          <p className="rounded-xl border-2 border-red-800 bg-red-100 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

        <div className="rounded-2xl border border-bege bg-bege p-4">
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>{reais(comanda.total_centavos)}</span>
          </p>
          <p className="flex justify-between">
            <span>Desconto</span>
            <span>- {reais(descontoC)}</span>
          </p>
          <p className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{reais(total)}</span>
          </p>
        </div>

        <input
          value={desconto}
          onChange={(e) => setDesconto(e.target.value)}
          inputMode="decimal"
          placeholder="Desconto em reais (opcional)"
          className={campo}
        />

        <h2 className="mt-2 text-xs font-bold uppercase tracking-widest text-marrom/70">
          Pagamentos
        </h2>

        {pagamentos.map((p, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-2 rounded-2xl border border-bege bg-bege p-3"
          >
            <span className="font-bold">
              {nomeMetodo(p.metodo)} · {reais(p.valor_centavos)}
              {p.metodo === "DINHEIRO" &&
                p.valor_recebido_centavos > p.valor_centavos &&
                ` (troco ${reais(p.valor_recebido_centavos - p.valor_centavos)})`}
            </span>

            <button
              onClick={() =>
                setPagamentos(pagamentos.filter((_, j) => j !== i))
              }
              className="h-9 shrink-0 rounded-lg border-2 border-red-800 px-3 font-bold text-red-800"
            >
              Remover
            </button>
          </div>
        ))}

        {falta > 0 && (
          <div className="flex flex-col gap-2 rounded-2xl border-2 border-marrom p-3">
            <div className="flex gap-2 overflow-x-auto">
              {METODOS.map(([k, nome]) => (
                <button
                  key={k}
                  onClick={() => setMetodo(k)}
                  className={`h-11 shrink-0 rounded-xl border-2 border-marrom px-4 font-bold ${
                    metodo === k ? "bg-laranja" : "bg-bege"
                  }`}
                >
                  {nome}
                </button>
              ))}
            </div>

            <input
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              inputMode="decimal"
              placeholder={`Valor (vazio = restante ${reais(falta)})`}
              className={campo}
            />

            {metodo === "DINHEIRO" && (
              <input
                value={recebido}
                onChange={(e) => setRecebido(e.target.value)}
                inputMode="decimal"
                placeholder="Valor recebido em dinheiro"
                className={campo}
              />
            )}

            <button
              onClick={adicionar}
              className="h-12 rounded-xl border-2 border-marrom bg-bege font-bold"
            >
              + Adicionar pagamento
            </button>
          </div>
        )}

        <p
          className={`rounded-xl p-3 font-bold ${
            falta === 0 ? "bg-green-100 text-green-900" : "bg-bege"
          }`}
        >
          {falta === 0
            ? "Conta quitada · falta R$ 0,00"
            : `Falta pagar ${reais(falta)}`}
        </p>
      </main>

      <div className="shrink-0 border-t border-bege bg-creme p-4">
        <button
          onClick={concluir}
          disabled={falta !== 0 || total === 0 || enviando}
          className="h-14 w-full rounded-2xl bg-laranja text-lg font-bold disabled:opacity-50"
        >
          {enviando ? "Registrando..." : "Concluir"}
        </button>
      </div>
    </div>
  );
}
