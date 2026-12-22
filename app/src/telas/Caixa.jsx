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
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#B5A899] bg-[#38332F] p-5 text-[#F0E7DC] shadow-sm">
          <p className="text-sm font-medium text-[#D4C2B0]">Total vendido</p>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {reais(r.total_vendido_centavos)}
          </p>
          <p className="mt-2 text-xs text-[#C9BFB3]">
            Vendas registradas no caixa
          </p>
        </div>

        <div className="rounded-2xl border border-[#A66C48] bg-[#A66C48] p-5 text-white shadow-sm">
          <p className="text-sm font-medium text-[#F3E5D9]">
            Dinheiro esperado na gaveta
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {reais(r.dinheiro_esperado_centavos)}
          </p>
          <p className="mt-2 text-xs text-[#F3E5D9]">
            Valor previsto em dinheiro
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-[#38332F]">Vendas por pagamento</h3>
          <span className="text-xs font-medium text-[#665D54]">
            Detalhamento
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {FORMAS.map(([k, nome]) => (
            <div
              key={k}
              className="rounded-xl border border-[#C9BFB3] bg-[#F3EDE5] p-3"
            >
              <p className="text-xs font-medium text-[#665D54]">{nome}</p>
              <p className="mt-1 font-bold text-[#38332F]">
                {reais(r.por_forma[k])}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
        <h3 className="mb-3 font-bold text-[#38332F]">
          Movimentações financeiras
        </h3>

        <div className="flex items-center justify-between border-b border-[#C9BFB3] py-3">
          <div>
            <p className="font-medium text-[#38332F]">Suprimentos</p>
            <p className="text-xs text-[#665D54]">
              Entradas adicionais no caixa
            </p>
          </div>
          <span className="font-semibold text-[#526344]">
            {reais(r.suprimentos_centavos)}
          </span>
        </div>

        <div className="flex items-center justify-between py-3">
          <div>
            <p className="font-medium text-[#38332F]">Sangrias</p>
            <p className="text-xs text-[#665D54]">Retiradas do caixa</p>
          </div>
          <span className="font-semibold text-[#963F35]">
            - {reais(r.sangrias_centavos)}
          </span>
        </div>
      </div>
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
    if (v === null) return setErro("Valor inválido");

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

  if (!caixa) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#C9BFB3] p-6 text-[#38332F]">
        <p className="text-sm font-medium">{erro || "Carregando caixa..."}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Caixa"
        subtitulo={
          fechado
            ? "Caixa fechado"
            : caixa.aberto
              ? "Caixa aberto"
              : "Caixa fechado"
        }
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 p-4 sm:p-6">
        {erro && (
          <p className="rounded-xl border border-[#A34F43] bg-[#F1DFDA] p-3 text-sm font-semibold text-[#963F35]">
            {erro}
          </p>
        )}

        {fechado && (
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl border border-[#B5A899] bg-[#E4E9DC] p-5">
              <p className="text-sm font-medium text-[#526344]">
                Operação concluída
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#38332F]">
                Caixa fechado com sucesso
              </h2>
              <p className="mt-1 text-sm text-[#665D54]">
                Confira abaixo o resumo financeiro deste caixa.
              </p>
            </div>

            <Resumo r={fechado} />

            <button
              onClick={aoVoltar}
              className="mt-2 h-14 rounded-2xl bg-[#A66C48] text-base font-bold text-white transition-colors hover:bg-[#895337]"
            >
              Voltar
            </button>
          </div>
        )}

        {!fechado && !caixa.aberto && (
          <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-5">
            <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-6 shadow-sm">
              <div className="mb-5">
                <p className="text-sm font-medium text-[#A66C48]">
                  Início do expediente
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#38332F]">
                  Abrir caixa
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#665D54]">
                  Informe o valor inicial disponível na gaveta para começar a
                  registrar as movimentações.
                </p>
              </div>

              <label className="mb-2 block text-sm font-semibold text-[#38332F]">
                Valor inicial
              </label>
              <input
                value={inicial}
                onChange={(e) => setInicial(e.target.value)}
                inputMode="decimal"
                placeholder="Ex.: 100,00"
                className="h-14 w-full rounded-xl border border-[#B5A899] bg-[#F3EDE5] px-4 font-semibold text-[#38332F] outline-none transition focus:border-[#A66C48] focus:ring-2 focus:ring-[#D4A47F]"
              />

              <p className="mt-2 text-xs text-[#665D54]">
                Você pode iniciar sem dinheiro de troco.
              </p>
            </div>

            <div className="rounded-xl border border-[#A66C48] bg-[#E9E0D5] p-4 text-sm text-[#665D54]">
              <p className="font-bold text-[#38332F]">Atenção</p>
              <p className="mt-1">
                Sem um caixa aberto, não será possível fechar contas.
              </p>
            </div>

            <button
              onClick={abrir}
              className="h-14 rounded-2xl bg-[#A66C48] text-base font-bold text-white shadow-sm transition-colors hover:bg-[#895337]"
            >
              Abrir caixa
            </button>
          </div>
        )}

        {!fechado && caixa.aberto && (
          <>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-[#665D54]">
                Caixa em funcionamento
              </p>
              <h2 className="text-xl font-bold text-[#38332F]">
                Resumo do expediente
              </h2>
              <p className="text-sm text-[#665D54]">
                Valor inicial: {reais(caixa.valor_inicial_centavos)}
              </p>
            </div>

            <Resumo r={caixa} />

            <div className="grid grid-cols-2 gap-3">
              <Botao
                variante="secundario"
                className="h-12 text-sm font-semibold sm:text-base"
                onClick={() => setMovimento("SANGRIA")}
              >
                Registrar sangria
              </Botao>
              <Botao
                variante="secundario"
                className="h-12 text-sm font-semibold sm:text-base"
                onClick={() => setMovimento("SUPRIMENTO")}
              >
                Registrar suprimento
              </Botao>
            </div>

            {caixa.movimentos.length > 0 && (
              <div className="flex flex-col gap-3">
                <Secao>Movimentos do caixa</Secao>

                {caixa.movimentos.map((m) => (
                  <Cartao key={m.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[#38332F]">
                          {m.tipo === "SANGRIA" ? "Sangria" : "Suprimento"}
                        </p>
                        <p className="mt-1 break-words text-sm text-[#665D54]">
                          {m.motivo}
                        </p>
                        <p className="mt-1 text-xs text-[#665D54]">
                          Registrado por {m.registrado_por}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 font-bold ${
                          m.tipo === "SANGRIA"
                            ? "text-[#963F35]"
                            : "text-[#526344]"
                        }`}
                      >
                        {m.tipo === "SANGRIA" ? "- " : "+ "}
                        {reais(m.valor_centavos)}
                      </span>
                    </div>
                  </Cartao>
                ))}
              </div>
            )}

            {caixa.movimentos.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#B5A899] bg-[#E9E0D5] p-5 text-center">
                <p className="font-semibold text-[#38332F]">
                  Nenhuma movimentação registrada
                </p>
                <p className="mt-1 text-sm text-[#665D54]">
                  Sangrias e suprimentos aparecerão aqui.
                </p>
              </div>
            )}

            <button
              onClick={() => setConfirmando(true)}
              className="mt-2 h-14 rounded-2xl border border-[#51463E] bg-[#38332F] text-base font-bold text-[#F0E7DC] transition-colors hover:bg-[#51463E]"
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
