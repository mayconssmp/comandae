import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { Confirmar } from "../componentes/modal";
import NovoMovimento from "../componentes/NovoMovimento";
import { Botao, Cartao, Secao } from "../componentes/ui";

const FORMAS = [
  ["PIX", "PIX"],
  ["DINHEIRO", "Dinheiro"],
  ["DEBITO", "Débito"],
  ["CREDITO", "Crédito"],
];

function Resumo({ r }) {
  return (
    <div className="rounded-2xl border border-bege bg-bege p-4">
      {FORMAS.map(([k, nome]) => (
        <p key={k} className="flex justify-between">
          <span>{nome}</span>
          <span>{reais(r.por_forma[k])}</span>
        </p>
      ))}
      <p className="mt-1 flex justify-between text-lg font-bold">
        <span>Total vendido</span>
        <span>{reais(r.total_vendido_centavos)}</span>
      </p>
      <p className="mt-2 flex justify-between font-bold">
        <p className="mt-2 flex justify-between text-sm">
          <span>Suprimentos</span>
          <span>{reais(r.suprimentos_centavos)}</span>
        </p>
        <p className="flex justify-between text-sm">
          <span>Sangrias</span>
          <span>- {reais(r.sangrias_centavos)}</span>
        </p>
        <span>Dinheiro esperado na gaveta</span>
        <span>{reais(r.dinheiro_esperado_centavos)}</span>
      </p>
    </div>
  );
}

export default function Caixa({ aoVoltar }) {
  const [caixa, setCaixa] = useState(null);
  const [inicial, setInicial] = useState("");
  const [erro, setErro] = useState("");
  const [fechado, setFechado] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  const [movimento, setMovimento] = useState(null);

  async function registrar(corpo) {
    await api(`/caixa/${movimento === "SANGRIA" ? "sangria" : "suprimento"}`, {
      metodo: "POST",
      corpo,
    });
    setMovimento(null);
    ler();
  }

  const ler = useCallback(
    () =>
      api("/caixa")
        .then(setCaixa)
        .catch((e) => setErro(e.message)),
    [],
  );

  useEffect(() => {
    ler();
  }, [ler]);

  async function abrir() {
    setErro("");
    const v = inicial.trim() ? paraCentavos(inicial) : 0;
    if (v === null) return setErro("valor inválido");

    try {
      await api("/caixa/abrir", {
        metodo: "POST",
        corpo: { valor_inicial_centavos: v },
      });
      ler();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function fechar() {
    setConfirmando(false);
    setErro("");

    try {
      setFechado(await api("/caixa/fechar", { metodo: "POST" }));
    } catch (e) {
      setErro(e.message);
    }
  }

  if (!caixa) return <p className="p-6">{erro || "Carregando..."}</p>;

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Caixa"
        subtitulo={
          fechado ? "Caixa fechado" : caixa.aberto ? "Aberto" : "Fechado"
        }
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-6">
        {erro && (
          <p className="rounded-xl border-2 border-red-800 bg-red-100 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

        {fechado && (
          <>
            <p className="rounded-xl bg-green-100 p-3 font-bold text-green-900">
              Caixa fechado.
            </p>
            <Resumo r={fechado} />
            <button
              onClick={aoVoltar}
              className="mt-auto h-14 rounded-2xl bg-laranja text-lg font-bold"
            >
              Voltar
            </button>
          </>
        )}

        {!fechado && !caixa.aberto && (
          <>
            <p className="rounded-xl border-2 border-laranja bg-orange-100 p-3 text-sm">
              <b>Atenção:</b> sem caixa aberto não é possível fechar contas.
            </p>

            <input
              value={inicial}
              onChange={(e) => setInicial(e.target.value)}
              inputMode="decimal"
              placeholder="Valor inicial da gaveta (troco)"
              className="h-12 rounded-xl border-2 border-marrom bg-white px-3 font-semibold"
            />

            <button
              onClick={abrir}
              className="mt-auto h-14 rounded-2xl bg-laranja text-lg font-bold"
            >
              Abrir caixa
            </button>
          </>
        )}

        {!fechado && caixa.aberto && (
          <>
            <p className="text-sm">
              Valor inicial: {reais(caixa.valor_inicial_centavos)}
            </p>

            <Resumo r={caixa} />

            <div className="flex gap-2">
              <Botao
                variante="secundario"
                className="h-12 flex-1 text-base"
                onClick={() => setMovimento("SANGRIA")}
              >
                Sangria
              </Botao>
              <Botao
                variante="secundario"
                className="h-12 flex-1 text-base"
                onClick={() => setMovimento("SUPRIMENTO")}
              >
                Suprimento
              </Botao>
            </div>
            {caixa.movimentos.length > 0 && (
              <>
                <Secao>Movimentos do caixa</Secao>
                {caixa.movimentos.map((m) => (
                  <Cartao key={m.id}>
                    <p className="flex justify-between font-bold">
                      <span>
                        {m.tipo === "SANGRIA" ? "Sangria" : "Suprimento"}
                      </span>
                      <span>
                        {m.tipo === "SANGRIA" ? "- " : ""}
                        {reais(m.valor_centavos)}
                      </span>
                    </p>
                    <p className="text-sm">
                      {m.motivo} · {m.registrado_por}
                    </p>
                  </Cartao>
                ))}
              </>
            )}

            <button
              onClick={() => setConfirmando(true)}
              className="mt-auto h-14 rounded-2xl bg-laranja text-lg font-bold"
            >
              Fechar caixa
            </button>
          </>
        )}
      </main>

      {confirmando && (
        <Confirmar
          titulo="Fechar o caixa agora?"
          aoConfirmar={fechar}
          aoCancelar={() => setConfirmando(false)}
        />
      )}
      {movimento && (
        <NovoMovimento
          tipo={movimento}
          aoConfirmar={registrar}
          aoCancelar={() => setMovimento(null)}
        />
      )}
    </div>
  );
}
