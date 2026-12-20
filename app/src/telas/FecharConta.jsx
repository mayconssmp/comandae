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
      <div className="flex min-h-screen flex-col bg-creme text-marrom">
        <Cabecalho
          titulo="Conta fechada"
          subtitulo={reais(fechada.total_centavos)}
        />

        <main className="flex flex-1 p-6">
          <Aviso tipo="ok">Conta quitada e fechada.</Aviso>
        </main>

        <footer className="sticky bottom-0 border-t-2 border-bege bg-creme p-4">
          <Botao className="w-full" onClick={aoConcluir}>
            Voltar às comandas
          </Botao>
        </footer>
      </div>
    );
  }

  if (!comanda) {
    return <p className="p-6">{erro || "Carregando..."}</p>;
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
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Fechar conta"
        subtitulo={comanda.identificador}
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-4 p-6">
        <div className="rounded-3xl bg-marrom p-5 text-center text-creme">
          <p className="text-sm">Falta pagar</p>

          <p className="text-4xl font-bold">{reais(Math.max(0, falta))}</p>

          <p className="mt-1 text-sm">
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
            className="self-start text-sm font-bold underline"
          >
            Aplicar desconto
          </button>
        )}

        {(comanda.pagamentos ?? []).length > 0 && (
          <ul className="flex flex-col divide-y divide-borda text-sm">
            {comanda.pagamentos.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <span>
                  {nomeMetodo(p.metodo)} · {reais(p.valor_centavos)}
                  {p.troco_centavos > 0 &&
                    ` · troco ${reais(p.troco_centavos)}`}
                </span>

                <button
                  onClick={() => setEstornando(p)}
                  className="font-bold underline"
                >
                  Estornar
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer className="sticky bottom-0 flex flex-col gap-2 border-t-2 border-bege bg-creme p-4">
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
