import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { reais, paraCentavos } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { PedirTexto } from "../componentes/modal";
import { Botao, Aviso, Campo, Chip } from "../componentes/ui";

const METODOS = [
  ["PIX", "PIX"],
  ["DINHEIRO", "Dinheiro"],
  ["DEBITO", "Débito"],
  ["CREDITO", "Crédito"],
];

const nomeMetodo = (m) => METODOS.find(([k]) => k === m)?.[1] ?? m;

function ResumoValor({ titulo, valor, destaque = false }) {
  return (
    <div className="flex flex-col gap-1">
      <span
        className={
          destaque ? "text-sm text-[#D4A47F]" : "text-xs text-[#C9BFB3]"
        }
      >
        {titulo}
      </span>
      <strong
        className={
          destaque
            ? "text-3xl font-bold text-[#F0E7DC]"
            : "text-base font-semibold text-[#F0E7DC]"
        }
      >
        {reais(valor)}
      </strong>
    </div>
  );
}

export default function FecharConta({ id, aoVoltar, aoConcluir }) {
  const [comanda, setComanda] = useState(null);
  const [desconto, setDesconto] = useState("");
  const [mostrarDesconto, setMostrarDesconto] = useState(false);
  const [metodo, setMetodo] = useState("PIX");
  const [valor, setValor] = useState("");
  const [recebido, setRecebido] = useState("");
  const [estornando, setEstornando] = useState(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [fechada, setFechada] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const ler = useCallback(
    () =>
      api(`/comandas/${id}`)
        .then((c) => {
          setComanda(c);
          return c;
        })
        .catch((e) => {
          setErro(e.message);
          throw e;
        }),
    [id],
  );

  useEffect(() => {
    ler()
      .then((c) => {
        if (c?.desconto_centavos > 0) {
          setDesconto((c.desconto_centavos / 100).toFixed(2).replace(".", ","));
          setMostrarDesconto(true);
        }
      })
      .catch(() => {});
  }, [ler]);

  if (fechada) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#38332F] text-[#F0E7DC]">
        <Cabecalho titulo="Fechamento" subtitulo={comanda?.identificador} />

        <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            <div className="mb-8 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#A66C48]/60" />
              <span className="text-xs font-medium uppercase tracking-[0.25em] text-[#D4A47F]">
                Comanda encerrada
              </span>
              <div className="h-px flex-1 bg-[#A66C48]/60" />
            </div>

            <div className="text-center">
              <div className="mx-auto mb-7 flex h-14 w-14 items-center justify-center rounded-full border border-[#A66C48] text-[#D4A47F]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-7 w-7"
                >
                  <path
                    d="m5 12 4 4L19 6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <h2 className="text-3xl font-semibold tracking-tight">
                Conta quitada.
              </h2>

              <p className="mt-3 text-sm text-[#C9BFB3]">
                Todos os pagamentos foram registrados e a conta foi fechada.
              </p>
            </div>

            <div className="my-10 border-y border-[#51463E] py-7 text-center">
              <p className="text-xs uppercase tracking-[0.18em] text-[#A99B8D]">
                Total da conta
              </p>

              <p className="mt-3 text-4xl font-semibold tracking-tight text-[#D4A47F]">
                {reais(fechada.total_centavos)}
              </p>

              <p className="mt-3 text-sm text-[#A99B8D]">
                {comanda?.identificador}
              </p>
            </div>

            <p className="text-center text-xs text-[#A99B8D]">
              Obrigado. O fechamento foi concluído com sucesso.
            </p>
          </div>
        </main>

        <footer className="border-t border-[#51463E] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-sm">
            <Botao className="w-full" onClick={aoConcluir}>
              Voltar às comandas
            </Botao>
          </div>
        </footer>
      </div>
    );
  }

  if (!comanda) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#C9BFB3] p-6 text-[#38332F]">
        <p className="text-center font-semibold">
          {erro || "Carregando conta..."}
        </p>
      </div>
    );
  }

  const descontoC = desconto.trim() ? paraCentavos(desconto) : 0;
  const aPagar = Math.max(0, comanda.total_centavos - (descontoC ?? 0));
  const pago = comanda.pago_centavos ?? 0;
  const falta = aPagar - pago;
  const pagamentos = comanda.pagamentos ?? [];

  async function registrar() {
    setErro("");
    setAviso("");

    if (descontoC === null) {
      return setErro("Desconto inválido");
    }

    const valorC = valor.trim() ? paraCentavos(valor) : falta;

    if (!valorC || valorC <= 0) {
      return setErro("Informe um valor válido");
    }

    if (valorC > falta) {
      return setErro("O valor é maior do que falta pagar");
    }

    const p = {
      metodo,
      valor_centavos: valorC,
    };

    if (metodo === "DINHEIRO") {
      const r = recebido.trim() ? paraCentavos(recebido) : valorC;

      if (r === null || r < valorC) {
        return setErro("Valor recebido menor que o valor pago");
      }

      p.valor_recebido_centavos = r;
    }

    setEnviando(true);

    try {
      const resp = await api(`/comandas/${id}/pagamentos`, {
        metodo: "POST",
        corpo: {
          pagamentos: [p],
          desconto_centavos: descontoC,
        },
      });

      const atualizada = await api(`/comandas/${id}`);

      setComanda(atualizada);
      setValor("");
      setRecebido("");

      setAviso(
        resp.troco_centavos > 0
          ? `Pagamento salvo! Troco: ${reais(resp.troco_centavos)}`
          : `Pagamento de ${reais(valorC)} salvo com sucesso!`,
      );
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  async function estornar(motivo) {
    const p = estornando;

    setEstornando(null);
    setErro("");
    setAviso("");

    try {
      await api(`/comandas/${id}/pagamentos/${p.id}/estornar`, {
        metodo: "POST",
        corpo: { motivo },
      });

      await ler();
      setAviso("Pagamento estornado com sucesso.");
    } catch (e) {
      setErro(e.message);
    }
  }

  async function fechar() {
    setErro("");

    if (descontoC === null) {
      return setErro("Desconto inválido");
    }

    if (falta !== 0) {
      return setErro(
        "A conta precisa estar totalmente quitada para ser fechada.",
      );
    }

    setEnviando(true);

    try {
      setFechada(
        await api(`/comandas/${id}/fechar`, {
          metodo: "POST",
          corpo: {
            desconto_centavos: descontoC,
          },
        }),
      );
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Fechar conta"
        subtitulo={comanda.identificador}
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 p-4 pb-6 sm:p-6">
        <section className="overflow-hidden rounded-2xl border border-[#51463E] bg-[#38332F] shadow-sm">
          <div className="p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4A47F]">
                  Resumo da conta
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#F0E7DC]">
                  {comanda.identificador}
                </h2>
              </div>

              <span className="rounded-full border border-[#A66C48] px-3 py-1 text-xs font-semibold text-[#D4A47F]">
                {falta > 0 ? "Em aberto" : falta === 0 ? "Quitada" : "Revisar"}
              </span>
            </div>

            <div className="rounded-xl bg-[#51463E] p-4">
              <p className="text-sm text-[#D4A47F]">Falta pagar</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-[#F0E7DC] sm:text-4xl">
                {reais(Math.max(0, falta))}
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#76675B]">
                <div
                  className="h-full rounded-full bg-[#C1845C] transition-all"
                  style={{
                    width: `${aPagar > 0 ? Math.min(100, (pago / aPagar) * 100) : 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <ResumoValor titulo="Total da conta" valor={aPagar} />
              <ResumoValor titulo="Já pago" valor={pago} />
            </div>
          </div>
        </section>

        {falta < 0 && (
          <Aviso>
            O desconto deixou o total abaixo do valor já pago. Ajuste o desconto
            antes de fechar a conta.
          </Aviso>
        )}

        {falta > 0 && (
          <section className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h2 className="font-bold">Registrar pagamento</h2>
              <p className="mt-1 text-sm text-[#665D54]">
                Escolha como o cliente está pagando.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {METODOS.map(([k, nome]) => (
                <Chip
                  key={k}
                  ativo={metodo === k}
                  className="justify-center py-3"
                  onClick={() => setMetodo(k)}
                >
                  {nome}
                </Chip>
              ))}
            </div>

            <div className="mt-4">
              <Campo
                rotulo="Valor do pagamento"
                inputMode="decimal"
                value={valor}
                placeholder={`Vazio para pagar ${reais(falta)}`}
                onChange={(e) => setValor(e.target.value)}
              />
            </div>

            {metodo === "DINHEIRO" && (
              <div className="mt-3">
                <Campo
                  rotulo="Valor recebido em dinheiro"
                  inputMode="decimal"
                  value={recebido}
                  placeholder="Vazio para valor exato"
                  onChange={(e) => setRecebido(e.target.value)}
                />
              </div>
            )}

            <p className="mt-3 text-xs text-[#665D54]">
              {metodo === "DINHEIRO"
                ? "Informe quanto o cliente entregou para calcular o troco."
                : "O pagamento será registrado no método selecionado."}
            </p>
          </section>
        )}

        <section className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 shadow-sm sm:p-5">
          <button
            type="button"
            onClick={() => setMostrarDesconto(!mostrarDesconto)}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <div>
              <h2 className="font-bold">Desconto</h2>
              <p className="mt-1 text-sm text-[#665D54]">
                {desconto.trim()
                  ? `Desconto aplicado: ${desconto}`
                  : "Adicionar desconto à conta"}
              </p>
            </div>

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B5A899] text-[#895337]">
              {mostrarDesconto ? "−" : "+"}
            </span>
          </button>

          {mostrarDesconto && (
            <div className="mt-4 border-t border-[#B5A899] pt-4">
              <Campo
                rotulo="Valor do desconto em reais"
                inputMode="decimal"
                value={desconto}
                placeholder="0,00"
                onChange={(e) => setDesconto(e.target.value)}
              />
              <p className="mt-2 text-xs text-[#665D54]">
                O desconto será considerado no total da conta.
              </p>
            </div>
          )}
        </section>

        {pagamentos.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-[#B5A899] bg-[#E9E0D5] shadow-sm">
            <div className="border-b border-[#B5A899] px-4 py-4 sm:px-5">
              <h2 className="font-bold">Pagamentos registrados</h2>
              <p className="mt-1 text-sm text-[#665D54]">
                {pagamentos.length}{" "}
                {pagamentos.length === 1
                  ? "pagamento registrado"
                  : "pagamentos registrados"}
              </p>
            </div>

            <ul className="divide-y divide-[#B5A899]">
              {pagamentos.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{nomeMetodo(p.metodo)}</p>
                    <p className="mt-1 text-sm text-[#665D54]">
                      {reais(p.valor_centavos)}
                    </p>
                    {p.troco_centavos > 0 && (
                      <p className="mt-1 text-xs text-[#657B55]">
                        Troco: {reais(p.troco_centavos)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setEstornando(p)}
                    className="shrink-0 rounded-lg border border-[#A34F43]/30 px-3 py-2 text-sm font-semibold text-[#963F35] transition hover:bg-[#F1DFDA]"
                  >
                    Estornar
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="sticky bottom-0 z-10 border-t border-[#B5A899] bg-[#C9BFB3]/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
          {erro && <Aviso>{erro}</Aviso>}
          {aviso && <Aviso tipo="ok">{aviso}</Aviso>}

          {falta > 0 && (
            <Botao className="w-full" disabled={enviando} onClick={registrar}>
              {enviando
                ? "Salvando..."
                : `Registrar pagamento · ${reais(falta)}`}
            </Botao>
          )}

          {falta === 0 && aPagar > 0 && (
            <Botao className="w-full" disabled={enviando} onClick={fechar}>
              {enviando ? "Fechando..." : "Confirmar fechamento da conta"}
            </Botao>
          )}
        </div>
      </footer>

      {estornando && (
        <PedirTexto
          titulo="Estornar pagamento"
          rotulo="Motivo"
          aoConfirmar={estornar}
          aoCancelar={() => setEstornando(null)}
        />
      )}
    </div>
  );
}
