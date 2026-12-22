import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { conectarSocket } from "../socket";
import { PedirTexto } from "../componentes/modal";
import { reais } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";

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
    <div className="min-h-screen bg-creme text-marrom">
      <header className="border-b-2 border-bege bg-white px-5 py-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-marrom/60">
          Sua conta
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">{identificador}</h1>
        <p className="mt-1 text-sm text-marrom/60">
          Confira os itens consumidos
        </p>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-5">
        <section className="rounded-3xl border border-bege bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-extrabold">Itens consumidos</h2>

          {grupos.length === 0 ? (
            <p className="text-center text-sm text-marrom/60">
              Nenhum item na conta.
            </p>
          ) : (
            <div className="divide-y divide-bege">
              {grupos.map((g) => (
                <div
                  key={g.chave}
                  className="flex items-start justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-base font-bold">{g.nome}</p>
                    <p className="mt-1 text-sm text-marrom/60">
                      {g.quantidade}x {reais(g.preco_unitario_centavos)}
                    </p>
                    {g.observacao && (
                      <p className="mt-1 text-xs text-marrom/60">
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
        </section>

        <section className="rounded-3xl border border-bege bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-extrabold">Resumo da conta</h2>

          <div className="flex justify-between py-2">
            <span>Total</span>
            <strong>{reais(total)}</strong>
          </div>

          <div className="flex justify-between py-2 text-green-800">
            <span>Já pago</span>
            <strong>{reais(pago)}</strong>
          </div>

          <div className="mt-2 flex justify-between border-t-2 border-bege pt-4 text-xl">
            <strong>Restante</strong>
            <strong className={falta > 0 ? "text-red-800" : "text-green-800"}>
              {reais(falta)}
            </strong>
          </div>
        </section>

        <section className="rounded-3xl border border-bege bg-white p-5 shadow-sm">
          <h2 className="text-lg font-extrabold">Dividir a conta</h2>
          <p className="mt-1 text-sm text-marrom/60">
            Simule quanto cada pessoa pagaria na divisão igual.
          </p>

          <label className="mt-4 block text-sm font-bold" htmlFor="pessoas">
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
            className="mt-2 h-14 w-full rounded-xl border-2 border-marrom bg-creme px-4 text-xl font-bold"
          />

          <div className="mt-4 rounded-2xl bg-bege p-4 text-center">
            <p className="text-sm font-semibold text-marrom/70">
              Valor por pessoa
            </p>
            <p className="mt-1 text-3xl font-extrabold">
              {reais(total / pessoas)}
            </p>
            <p className="mt-1 text-xs text-marrom/60">
              Divisão do valor total da conta
            </p>
          </div>
        </section>

        <p className="px-3 text-center text-xs text-marrom/60">
          Esta tela é apenas para consulta. A divisão não registra pagamentos.
        </p>

        <button
          onClick={aoVoltar}
          className="h-14 rounded-2xl bg-laranja text-lg font-extrabold"
        >
          Voltar ao atendimento
        </button>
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

  if (!comanda) return <p className="p-6">{erro || "Carregando..."}</p>;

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
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo={comanda.identificador}
        subtitulo={`Total ${reais(total)}`}
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-6">
        {erro && (
          <p className="rounded-xl border-2 border-red-800 bg-red-100 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

        <button
          onClick={() => setMostrarConta(true)}
          className="h-14 rounded-2xl border-2 border-marrom bg-white text-lg font-bold"
        >
          Mostrar conta ao cliente
        </button>

        <div className="rounded-2xl border border-bege bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-bold">Resumo da conta</h2>

          <div className="flex justify-between py-1">
            <span>Total</span>
            <strong>{reais(total)}</strong>
          </div>

          <div className="flex justify-between py-1 text-green-800">
            <span>Já pago</span>
            <strong>{reais(pago)}</strong>
          </div>

          <div className="mt-2 flex justify-between border-t border-bege pt-3 text-lg">
            <strong>Falta pagar</strong>
            <strong className={falta > 0 ? "text-red-800" : "text-green-800"}>
              {reais(falta)}
            </strong>
          </div>

          {comanda.pagamentos?.length > 0 && (
            <div className="mt-4 border-t border-bege pt-3">
              <h3 className="mb-2 text-sm font-bold">Pagamentos registrados</h3>

              {comanda.pagamentos.map((p) => (
                <div
                  key={p.id}
                  className="flex justify-between gap-2 py-1 text-sm"
                >
                  <span>{METODOS[p.metodo] ?? p.metodo}</span>
                  <strong>{reais(p.valor_centavos)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <h2 className="text-xs font-bold uppercase tracking-widest text-marrom/70">
          Na comanda
        </h2>

        {grupos.length === 0 && <p>Nenhum item ainda.</p>}

        {grupos.map((g) => (
          <div
            key={g.chave}
            className="rounded-2xl border border-bege bg-bege p-3"
          >
            <div className="flex justify-between font-bold">
              <span>
                {g.quantidade}x {g.nome}
              </span>
              <span>{reais(g.subtotal)}</span>
            </div>

            <p className="text-sm">
              {g.observacao && `${g.observacao} · `}
              Lançado por {g.lancado_por}
            </p>

            <div className="mt-2 flex gap-2">
              {podeCancelar(g.itens[0]) && (
                <button
                  onClick={() => setCancelando(g.itens[g.itens.length - 1])}
                  className="h-10 flex-1 rounded-xl border-2 border-red-800 font-bold text-red-800"
                >
                  − 1
                </button>
              )}

              <button
                onClick={() => lancar(g.produto_id, g.observacao ?? "")}
                className="h-10 flex-1 rounded-xl border-2 border-marrom bg-laranja font-bold"
              >
                + 1
              </button>
            </div>
          </div>
        ))}

        {cancelados.length > 0 && (
          <>
            <h2 className="mt-2 text-xs font-bold uppercase tracking-widest text-marrom/70">
              Cancelados
            </h2>

            {cancelados.map((i) => (
              <p key={i.id} className="text-sm line-through opacity-70">
                {i.quantidade}x {i.nome} · {i.motivo_cancelamento}
              </p>
            ))}
          </>
        )}

        {usuario.nivel_acesso === "ADMIN" && grupos.length > 0 && (
          <button
            onClick={aoFechar}
            className="mt-2 h-14 rounded-2xl bg-laranja text-lg font-bold"
          >
            {falta > 0
              ? `Registrar pagamento · ${reais(falta)}`
              : "Conta quitada"}
          </button>
        )}

        <h2 className="mt-3 text-xs font-bold uppercase tracking-widest text-marrom/70">
          Lançar itens
        </h2>

        <input
          value={obs}
          onChange={(e) => setObs(e.target.value)}
          maxLength={140}
          placeholder="Observação do próximo item (ex.: sem cebola)"
          className="h-12 rounded-xl border-2 border-marrom bg-white px-3"
        />

        <div className="flex gap-2 overflow-x-auto">
          {categorias.map((c) => (
            <button
              key={c}
              onClick={() => setCategoria(c)}
              className={`h-11 shrink-0 rounded-xl border-2 border-marrom px-4 font-bold ${
                categoria === c ? "bg-laranja" : "bg-bege"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {produtos
          .filter((p) => p.categoria === categoria)
          .map((p) => (
            <button
              key={p.id}
              onClick={() => lancar(p.id)}
              disabled={!p.disponivel}
              className="flex items-center justify-between rounded-2xl border border-bege bg-bege p-4 text-left disabled:opacity-50"
            >
              <span className="font-bold">
                {p.nome}
                {!p.disponivel && " · Acabou"}
              </span>
              <span className="font-bold">{reais(p.preco_centavos)} +</span>
            </button>
          ))}
      </main>

      <footer className="sticky bottom-0 border-t-2 border-marrom bg-creme p-4">
        <button
          onClick={aoVoltar}
          className="h-14 w-full rounded-2xl border-2 border-marrom bg-laranja text-lg font-bold"
        >
          Salvar e voltar
        </button>

        <p className="mt-1 text-center text-xs text-marrom/70">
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
