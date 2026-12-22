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
      <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
        <Cabecalho
          titulo="Conta fechada"
          subtitulo={reais(fechada.total_centavos)}
        />

        <main className="flex flex-1 p-6">
          <Aviso tipo="ok">Conta quitada e fechada.</Aviso>
        </main>

        <footer className="sticky bottom-0 border-t border-[#B5A899] bg-[#C9BFB3] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Botao className="w-full" onClick={aoConcluir}>
            Voltar às comandas
          </Botao>
        </footer>
      </div>
    );
  }

  if (!comanda) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#C9BFB3] p-6 text-[#38332F]">
        <p className="text-center font-semibold">{erro || "Carregando..."}</p>
      </div>
    );
  }

  const descontoC = desconto.trim() ? paraCentavos(desconto) : 0;

  const aPagar = Math.max(0, comanda.total_centavos - (descontoC ?? 0));

  const pago = comanda.pago_centavos ?? 0;
  const falta = aPagar - pago;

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
    setEnviando(true);

    try {
      setFechada(
        await api(`/comandas/${id}/fechar`, {
          metodo: "POST",
          corpo: {
            desconto_centavos: descontoC ?? 0,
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
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Fechar conta"
        subtitulo={comanda.identificador}
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        <div className="rounded-2xl border border-[#51463E] bg-[#38332F] p-5 text-center text-[#F0E7DC] shadow-sm">
          <p className="text-sm text-[#C9BFB3]">Falta pagar</p>

          <p className="text-4xl font-bold">{reais(Math.max(0, falta))}</p>

          <p className="mt-1 text-sm text-[#C9BFB3]">
            Total {reais(aPagar)}
            {pago > 0 && ` · pago ${reais(pago)}`}
          </p>
        </div>

        {falta < 0 && (
          <Aviso>O desconto deixa a conta abaixo do que já foi pago.</Aviso>
        )}

        {falta > 0 && (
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

            <Campo
              rotulo="Valor"
              inputMode="decimal"
              value={valor}
              placeholder={`vazio = ${reais(falta)}`}
              onChange={(e) => setValor(e.target.value)}
            />

            {metodo === "DINHEIRO" && (
              <Campo
                rotulo="Recebido em dinheiro"
                inputMode="decimal"
                value={recebido}
                onChange={(e) => setRecebido(e.target.value)}
              />
            )}
          </>
        )}

        {mostrarDesconto ? (
          <Campo
            rotulo="Desconto em reais"
            inputMode="decimal"
            value={desconto}
            onChange={(e) => setDesconto(e.target.value)}
          />
        ) : (
          <button
            onClick={() => setMostrarDesconto(true)}
            className="self-start text-sm font-bold text-[#895337] underline decoration-[#A66C48] underline-offset-4"
          >
            Aplicar desconto
          </button>
        )}

        {(comanda.pagamentos ?? []).length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 shadow-sm">
            <h2 className="mb-3 font-bold">Pagamentos registrados</h2>

            <ul className="flex flex-col divide-y divide-[#B5A899] text-sm">
              {comanda.pagamentos.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{nomeMetodo(p.metodo)}</p>

                    <p className="text-[#665D54]">
                      {reais(p.valor_centavos)}
                      {p.troco_centavos > 0 &&
                        ` · troco ${reais(p.troco_centavos)}`}
                    </p>
                  </div>

                  <button
                    onClick={() => setEstornando(p)}
                    className="shrink-0 font-bold text-[#A34F43] underline decoration-[#A34F43] underline-offset-4"
                  >
                    Estornar
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-[#B5A899] bg-[#C9BFB3] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Aviso>{erro}</Aviso>
        <Aviso tipo="ok">{aviso}</Aviso>

        {falta > 0 && (
          <Botao className="w-full" disabled={enviando} onClick={registrar}>
            {enviando ? "Salvando..." : "Registrar pagamento"}
          </Botao>
        )}

        {falta === 0 && aPagar > 0 && (
          <Botao className="w-full" disabled={enviando} onClick={fechar}>
            {enviando ? "Fechando..." : "Fechar conta"}
          </Botao>
        )}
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
