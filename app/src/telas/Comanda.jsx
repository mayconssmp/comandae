import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { conectarSocket } from "../socket";
import { PedirTexto } from "../componentes/modal";
import { reais } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { Aviso, Botao, Campo, Cartao, Chip } from "../componentes/ui";

function agrupar(itens) {
  const grupos = new Map();

  for (const i of itens.filter((x) => x.status === "ATIVO")) {
    const chave = `${i.produto_id}|${i.observacao ?? ""}|${i.preco_unitario_centavos}|${i.lancado_por_id}`;

    const g = grupos.get(chave) ?? {
      chave,
      produto_id: i.produto_id,
      nome: i.nome,
      observacao: i.observacao,
      lancado_por: i.lancado_por,
      preco_unitario_centavos: i.preco_unitario_centavos,
      quantidade: 0,
      subtotal: 0,
      itens: [],
    };

    g.quantidade += i.quantidade;
    g.subtotal += i.quantidade * i.preco_unitario_centavos;
    g.itens.push(i);
    grupos.set(chave, g);
  }

  return [...grupos.values()];
}

const METODOS = {
  PIX: "PIX",
  DINHEIRO: "Dinheiro",
  DEBITO: "Débito",
  CREDITO: "Crédito",
};

function ContaCliente({ identificador, grupos, total, pago, falta, aoVoltar }) {
  const [pessoas, setPessoas] = useState(2);

  return (
    <div className="min-h-screen bg-[#C9BFB3] text-[#38332F]">
      <header className="border-b border-[#51463E] bg-[#38332F] px-5 py-6 text-center shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C9BFB3]">
          Sua conta
        </p>

        <h1 className="mt-2 text-3xl font-extrabold text-[#F0E7DC]">
          {identificador}
        </h1>

        <p className="mt-1 text-sm text-[#C9BFB3]">
          Confira os itens consumidos
        </p>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-5">
        <Cartao className="rounded-2xl border-[#B5A899] bg-[#E9E0D5] p-5">
          <h2 className="mb-4 text-lg font-extrabold">Itens consumidos</h2>

          {grupos.length === 0 ? (
            <p className="text-center text-sm text-[#665D54]">
              Nenhum item na conta.
            </p>
          ) : (
            <div className="divide-y divide-[#B5A899]">
              {grupos.map((g) => (
                <div
                  key={g.chave}
                  className="flex items-start justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-base font-bold">{g.nome}</p>

                    <p className="mt-1 text-sm text-[#665D54]">
                      {g.quantidade}x {reais(g.preco_unitario_centavos)}
                    </p>

                    {g.observacao && (
                      <p className="mt-1 text-xs text-[#665D54]">
                        {g.observacao}
                      </p>
                    )}
                  </div>

                  <strong className="shrink-0 text-base">
                    {reais(g.subtotal)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </Cartao>

        <Cartao className="rounded-2xl border-[#B5A899] bg-[#E9E0D5] p-5">
          <h2 className="mb-3 text-lg font-extrabold">Resumo da conta</h2>

          <div className="flex justify-between py-2">
            <span className="text-[#665D54]">Total</span>
            <strong>{reais(total)}</strong>
          </div>

          <div className="flex justify-between py-2 text-[#657B55]">
            <span>Já pago</span>
            <strong>{reais(pago)}</strong>
          </div>

          <div className="mt-2 flex justify-between border-t border-[#B5A899] pt-4 text-xl">
            <strong>Restante</strong>

            <strong className={falta > 0 ? "text-[#A34F43]" : "text-[#657B55]"}>
              {reais(falta)}
            </strong>
          </div>
        </Cartao>

        <Cartao className="rounded-2xl border-[#B5A899] bg-[#E9E0D5] p-5">
          <h2 className="text-lg font-extrabold">Dividir a conta</h2>

          <p className="mt-1 text-sm text-[#665D54]">
            Simule quanto cada pessoa pagaria na divisão igual.
          </p>

          <label
            className="mt-4 block text-sm font-bold text-[#665D54]"
            htmlFor="pessoas"
          >
            Número de pessoas
          </label>

          <input
            id="pessoas"
            type="number"
            min="1"
            max="99"
            step="1"
            value={pessoas}
            onChange={(e) => {
              const valor = Number(e.target.value);

              setPessoas(
                Number.isInteger(valor) && valor >= 1 && valor <= 99
                  ? valor
                  : 1,
              );
            }}
            className="mt-2 h-12 w-full rounded-xl border border-[#B5A899] bg-[#F3EDE5] px-4 text-xl font-bold text-[#38332F] focus:border-[#A66C48] focus:outline-none focus:ring-2 focus:ring-[#C1845C]/30"
          />

          <div className="mt-4 rounded-xl border border-[#B5A899] bg-[#DFD2C4] p-4 text-center">
            <p className="text-sm font-semibold text-[#665D54]">
              Valor por pessoa
            </p>

            <p className="mt-1 text-3xl font-extrabold text-[#38332F]">
              {reais(total / pessoas)}
            </p>

            <p className="mt-1 text-xs text-[#665D54]">
              Divisão do valor total da conta
            </p>
          </div>
        </Cartao>

        <p className="px-3 text-center text-xs text-[#665D54]">
          Esta tela é apenas para consulta. A divisão não registra pagamentos.
        </p>

        <Botao className="w-full" onClick={aoVoltar}>
          Voltar ao atendimento
        </Botao>
      </main>
    </div>
  );
}

export default function Comanda({ id, usuario, aoVoltar, aoFechar }) {
  const [comanda, setComanda] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [categoria, setCategoria] = useState(null);
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState("");
  const [cancelando, setCancelando] = useState(null);
  const [mostrarConta, setMostrarConta] = useState(false);

  const recarregar = useCallback(
    () =>
      api(`/comandas/${id}`)
        .then((c) => {
          setComanda(c);
          setErro("");
          return c;
        })
        .catch((e) => setErro(e.message)),
    [id],
  );

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  useEffect(() => {
    const socket = conectarSocket();

    if (!socket) return;

    const atualizar = (evento) => {
      if (Number(evento.comanda_id) === Number(id)) {
        recarregar();
      }
    };

    socket.on("comandas:atualizar", atualizar);
    socket.on("connect", recarregar);

    return () => {
      socket.off("comandas:atualizar", atualizar);
      socket.off("connect", recarregar);
    };
  }, [id, recarregar]);

  useEffect(() => {
    api("/produtos")
      .then((p) => {
        setProdutos(p);
        setCategoria(p[0]?.categoria ?? null);
      })
      .catch((e) => setErro(e.message));
  }, []);

  async function lancar(produtoId, observacao = obs.trim()) {
    setErro("");

    try {
      await api(`/comandas/${id}/itens`, {
        metodo: "POST",
        corpo: {
          produto_id: Number(produtoId),
          quantidade: 1,
          ...(observacao ? { observacao } : {}),
        },
      });

      if (observacao === obs.trim()) setObs("");
      recarregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function cancelar(motivo) {
    try {
      await api(`/comandas/${id}/itens/${cancelando.id}/cancelar`, {
        metodo: "POST",
        corpo: { motivo },
      });

      setCancelando(null);
      recarregar();
    } catch (e) {
      setCancelando(null);
      setErro(e.message);
    }
  }

  if (!comanda) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#C9BFB3] p-6 text-[#38332F]">
        <p className="text-center font-semibold">{erro || "Carregando..."}</p>
      </div>
    );
  }

  const grupos = agrupar(comanda.itens);
  const cancelados = comanda.itens.filter((i) => i.status === "CANCELADO");
  const categorias = [...new Set(produtos.map((p) => p.categoria))];

  const total = comanda.total_centavos ?? 0;
  const pago = comanda.pago_centavos ?? 0;
  const falta = comanda.falta_centavos ?? Math.max(0, total - pago);

  const podeCancelar = (i) =>
    usuario.nivel_acesso === "ADMIN" ||
    String(i.lancado_por_id) === String(usuario.id);

  if (mostrarConta) {
    return (
      <ContaCliente
        identificador={comanda.identificador}
        grupos={grupos}
        total={total}
        pago={pago}
        falta={falta}
        aoVoltar={() => setMostrarConta(false)}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo={comanda.identificador}
        subtitulo={`Total ${reais(total)}`}
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-4 sm:p-6">
        {erro && <Aviso>{erro}</Aviso>}

        <Botao
          variante="secundario"
          className="w-full"
          onClick={() => setMostrarConta(true)}
        >
          Mostrar conta ao cliente
        </Botao>

        <Cartao className="border-[#B5A899] bg-[#E9E0D5]">
          <h2 className="mb-3 font-bold">Resumo da conta</h2>

          <div className="flex justify-between py-1">
            <span className="text-[#665D54]">Total</span>
            <strong>{reais(total)}</strong>
          </div>

          <div className="flex justify-between py-1 text-[#657B55]">
            <span>Já pago</span>
            <strong>{reais(pago)}</strong>
          </div>

          <div className="mt-2 flex justify-between border-t border-[#B5A899] pt-3 text-lg">
            <strong>Falta pagar</strong>

            <strong className={falta > 0 ? "text-[#A34F43]" : "text-[#657B55]"}>
              {reais(falta)}
            </strong>
          </div>

          {comanda.pagamentos?.length > 0 && (
            <div className="mt-4 border-t border-[#B5A899] pt-3">
              <h3 className="mb-2 text-sm font-bold">Pagamentos registrados</h3>

              {comanda.pagamentos.map((p) => (
                <div
                  key={p.id}
                  className="flex justify-between gap-2 py-1 text-sm"
                >
                  <span className="text-[#665D54]">
                    {METODOS[p.metodo] ?? p.metodo}
                  </span>

                  <strong>{reais(p.valor_centavos)}</strong>
                </div>
              ))}
            </div>
          )}
        </Cartao>

        <h2 className="mt-2 text-xs font-bold uppercase tracking-widest text-[#786B5E]">
          Na comanda
        </h2>

        {grupos.length === 0 && (
          <Cartao className="border-dashed border-[#B5A899] text-center text-sm text-[#665D54]">
            Nenhum item ainda.
          </Cartao>
        )}

        {grupos.map((g) => (
          <Cartao key={g.chave} className="border-[#B5A899] bg-[#E9E0D5] p-3">
            <div className="flex justify-between gap-3 font-bold">
              <span>
                {g.quantidade}x {g.nome}
              </span>

              <span className="shrink-0">{reais(g.subtotal)}</span>
            </div>

            <p className="mt-1 text-sm text-[#665D54]">
              {g.observacao && `${g.observacao} · `}
              Lançado por {g.lancado_por}
            </p>

            <div className="mt-3 flex gap-2">
              {podeCancelar(g.itens[0]) && (
                <Botao
                  variante="perigo"
                  className="h-10 flex-1 text-sm"
                  onClick={() => setCancelando(g.itens[g.itens.length - 1])}
                >
                  − 1
                </Botao>
              )}

              <Botao
                className="h-10 flex-1 text-sm"
                onClick={() => lancar(g.produto_id, g.observacao ?? "")}
              >
                + 1
              </Botao>
            </div>
          </Cartao>
        ))}

        {cancelados.length > 0 && (
          <>
            <h2 className="mt-2 text-xs font-bold uppercase tracking-widest text-[#786B5E]">
              Cancelados
            </h2>

            <Cartao className="border-[#B5A899] bg-[#E4D8CF]">
              {cancelados.map((i) => (
                <p
                  key={i.id}
                  className="py-1 text-sm text-[#786B5E] line-through"
                >
                  {i.quantidade}x {i.nome} · {i.motivo_cancelamento}
                </p>
              ))}
            </Cartao>
          </>
        )}

        {usuario.nivel_acesso === "ADMIN" && grupos.length > 0 && (
          <Botao className="mt-2 w-full" onClick={aoFechar}>
            {falta > 0
              ? `Registrar pagamento · ${reais(falta)}`
              : "Conta quitada"}
          </Botao>
        )}

        <h2 className="mt-3 text-xs font-bold uppercase tracking-widest text-[#786B5E]">
          Lançar itens
        </h2>

        <Campo
          value={obs}
          onChange={(e) => setObs(e.target.value)}
          maxLength={140}
          placeholder="Observação do próximo item (ex.: sem cebola)"
        />

        <div className="flex gap-2 overflow-x-auto pb-1">
          {categorias.map((c) => (
            <Chip
              key={c}
              ativo={categoria === c}
              aria-pressed={categoria === c}
              onClick={() => setCategoria(c)}
            >
              {c}
            </Chip>
          ))}
        </div>

        {produtos
          .filter((p) => p.categoria === categoria)
          .map((p) => (
            <button
              key={p.id}
              onClick={() => lancar(p.id)}
              disabled={!p.disponivel}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 text-left text-[#38332F] shadow-sm transition-colors hover:border-[#A66C48] hover:bg-[#DFD2C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1845C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="font-bold">
                {p.nome}
                {!p.disponivel && (
                  <span className="text-[#A34F43]"> · Acabou</span>
                )}
              </span>

              <span className="shrink-0 font-bold text-[#A66C48]">
                {reais(p.preco_centavos)} +
              </span>
            </button>
          ))}
      </main>

      <footer className="sticky bottom-0 border-t border-[#B5A899] bg-[#C9BFB3] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Botao className="w-full" onClick={aoVoltar}>
          Salvar e voltar
        </Botao>

        <p className="mt-2 text-center text-xs text-[#665D54]">
          Os itens já são gravados ao tocar neles.
        </p>
      </footer>

      {cancelando && (
        <PedirTexto
          titulo="Cancelar item"
          rotulo="Motivo"
          aoConfirmar={cancelar}
          aoCancelar={() => setCancelando(null)}
        />
      )}
    </div>
  );
}
