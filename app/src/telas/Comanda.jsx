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
    <div className="flex min-h-dvh flex-col bg-[#C9BFB3] text-[#38332F]">
      <header className="shrink-0 border-b border-[#51463E] bg-[#38332F] px-5 py-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4A47F]">
          Consulta da conta
        </p>

        <h1 className="mt-2 text-2xl font-bold text-[#F0E7DC]">
          {identificador}
        </h1>

        <p className="mt-1 text-sm text-[#C9BFB3]">
          Confira os itens e valores consumidos
        </p>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-4 py-6 sm:px-6">
        <Cartao className="border border-[#B5A899] bg-[#E9E0D5]">
          <div className="mb-3 border-b border-[#B5A899] pb-3">
            <h2 className="font-bold">Itens consumidos</h2>
            <p className="mt-1 text-xs text-[#665D54]">
              Confira os produtos lançados na comanda.
            </p>
          </div>

          {grupos.length === 0 ? (
            <p className="py-5 text-center text-sm text-[#665D54]">
              Nenhum item na conta.
            </p>
          ) : (
            <div className="divide-y divide-[#B5A899]">
              {grupos.map((g) => (
                <div key={g.chave} className="flex justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{g.nome}</p>
                    <p className="mt-1 text-sm text-[#665D54]">
                      {g.quantidade}x {reais(g.preco_unitario_centavos)}
                    </p>

                    {g.observacao && (
                      <p className="mt-1 text-xs text-[#665D54]">
                        {g.observacao}
                      </p>
                    )}
                  </div>

                  <strong className="shrink-0">{reais(g.subtotal)}</strong>
                </div>
              ))}
            </div>
          )}
        </Cartao>

        <Cartao className="border border-[#B5A899] bg-[#E9E0D5]">
          <h2 className="mb-3 font-bold">Resumo financeiro</h2>

          <div className="flex justify-between py-2 text-sm">
            <span className="text-[#665D54]">Total</span>
            <strong>{reais(total)}</strong>
          </div>

          <div className="flex justify-between py-2 text-sm">
            <span className="text-[#657B55]">Já pago</span>
            <strong className="text-[#657B55]">{reais(pago)}</strong>
          </div>

          <div className="mt-2 flex justify-between border-t border-[#B5A899] pt-3">
            <strong>Restante</strong>
            <strong className={falta > 0 ? "text-[#A34F43]" : "text-[#657B55]"}>
              {reais(falta)}
            </strong>
          </div>
        </Cartao>

        <Cartao className="border border-[#B5A899] bg-[#E9E0D5]">
          <h2 className="font-bold">Dividir a conta</h2>

          <p className="mt-1 text-sm text-[#665D54]">
            Simule a divisão igual entre as pessoas.
          </p>

          <label
            className="mt-4 block text-sm font-semibold text-[#665D54]"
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
            className="mt-2 h-11 w-full rounded-lg border border-[#B5A899] bg-[#F3EDE5] px-3 font-semibold text-[#38332F] focus:border-[#A66C48] focus:outline-none focus:ring-2 focus:ring-[#C1845C]/30"
          />

          <div className="mt-4 border-t border-[#B5A899] pt-4">
            <p className="text-xs font-semibold text-[#665D54]">
              VALOR POR PESSOA
            </p>

            <p className="mt-1 text-2xl font-bold text-[#38332F]">
              {reais(total / pessoas)}
            </p>
          </div>
        </Cartao>

        <p className="text-center text-xs text-[#665D54]">
          A divisão é apenas uma simulação e não registra pagamentos.
        </p>

        <Botao className="w-full" onClick={aoVoltar}>
          Voltar ao atendimento
        </Botao>
      </main>
    </div>
  );
}

function ResumoFinanceiro({ total, pago, falta, pagamentos }) {
  return (
    <Cartao className="border border-[#B5A899] bg-[#E9E0D5]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
            Financeiro
          </p>
          <h2 className="mt-1 font-bold">Resumo da conta</h2>
        </div>

        <span className="rounded-md bg-[#38332F] px-3 py-1.5 text-xs font-semibold text-[#F0E7DC]">
          {falta > 0 ? "Em aberto" : "Quitada"}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-[#B5A899] border-y border-[#B5A899] py-3">
        <div className="pr-2">
          <p className="text-xs text-[#665D54]">Total</p>
          <p className="mt-1 text-sm font-bold">{reais(total)}</p>
        </div>

        <div className="px-2">
          <p className="text-xs text-[#665D54]">Pago</p>
          <p className="mt-1 text-sm font-bold text-[#657B55]">{reais(pago)}</p>
        </div>

        <div className="pl-2">
          <p className="text-xs text-[#665D54]">Restante</p>
          <p
            className={`mt-1 text-sm font-bold ${
              falta > 0 ? "text-[#A34F43]" : "text-[#657B55]"
            }`}
          >
            {reais(falta)}
          </p>
        </div>
      </div>

      {pagamentos?.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-[#665D54]">
            Ver pagamentos registrados ({pagamentos.length})
          </summary>

          <div className="mt-2 divide-y divide-[#B5A899]">
            {pagamentos.map((p) => (
              <div
                key={p.id}
                className="flex justify-between gap-3 py-2 text-sm"
              >
                <span className="text-[#665D54]">
                  {METODOS[p.metodo] ?? p.metodo}
                </span>

                <strong>{reais(p.valor_centavos)}</strong>
              </div>
            ))}
          </div>
        </details>
      )}
    </Cartao>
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

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
        {erro && <Aviso>{erro}</Aviso>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
              Atendimento
            </p>
            <h2 className="mt-1 text-lg font-bold">{comanda.identificador}</h2>
          </div>

          <button
            onClick={() => setMostrarConta(true)}
            className="h-14 rounded-2xl border-2 border-marrom bg-white px-5 text-sm font-bold tracking-normal"
          >
            Mostrar conta ao cliente
          </button>
        </div>

        <ResumoFinanceiro
          total={total}
          pago={pago}
          falta={falta}
          pagamentos={comanda.pagamentos}
        />

        {usuario.nivel_acesso === "ADMIN" && grupos.length > 0 && (
          <Botao className="w-full" onClick={aoFechar}>
            {falta > 0 ? `Fechar conta · ${reais(falta)}` : "Conta quitada"}
          </Botao>
        )}

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
                Consumo
              </p>
              <h2 className="mt-1 text-lg font-bold">Itens da comanda</h2>
            </div>

            <span className="text-xs font-medium text-[#665D54]">
              {grupos.reduce((s, g) => s + g.quantidade, 0)} itens
            </span>
          </div>

          {grupos.length === 0 ? (
            <Cartao className="border border-dashed border-[#B5A899] bg-[#E9E0D5] text-center text-sm text-[#665D54]">
              Nenhum item lançado nesta comanda.
            </Cartao>
          ) : (
            <div className="divide-y divide-[#B5A899] overflow-hidden rounded-xl border border-[#B5A899] bg-[#E9E0D5]">
              {grupos.map((g) => (
                <div key={g.chave} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-[#38332F]">{g.nome}</p>

                      <p className="mt-1 text-xs text-[#665D54]">
                        {g.quantidade}x {reais(g.preco_unitario_centavos)}
                      </p>

                      {g.observacao && (
                        <p className="mt-1 text-xs text-[#665D54]">
                          {g.observacao}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-[#927F70]">
                        Lançado por {g.lancado_por}
                      </p>
                    </div>

                    <strong className="shrink-0 text-sm">
                      {reais(g.subtotal)}
                    </strong>
                  </div>

                  <div className="mt-3 flex gap-2">
                    {podeCancelar(g.itens[0]) && (
                      <Botao
                        variante="perigo"
                        className="h-9 flex-1 text-sm"
                        onClick={() =>
                          setCancelando(g.itens[g.itens.length - 1])
                        }
                      >
                        Remover 1
                      </Botao>
                    )}

                    <Botao
                      className="h-9 flex-1 text-sm"
                      onClick={() => lancar(g.produto_id, g.observacao ?? "")}
                    >
                      Adicionar 1
                    </Botao>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {cancelados.length > 0 && (
          <details className="rounded-xl border border-[#B5A899] bg-[#E4D8CF] p-4">
            <summary className="cursor-pointer text-sm font-semibold text-[#665D54]">
              Itens cancelados ({cancelados.length})
            </summary>

            <div className="mt-3 divide-y divide-[#B5A899]">
              {cancelados.map((i) => (
                <p key={i.id} className="py-2 text-sm text-[#786B5E]">
                  <span className="line-through">
                    {i.quantidade}x {i.nome}
                  </span>
                  {i.motivo_cancelamento && ` · ${i.motivo_cancelamento}`}
                </p>
              ))}
            </div>
          </details>
        )}

        <section className="mt-2">
          <div className="mb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
              Catálogo
            </p>
            <h2 className="mt-1 text-lg font-bold">Adicionar produtos</h2>
          </div>

          <Campo
            value={obs}
            onChange={(e) => setObs(e.target.value)}
            maxLength={140}
            placeholder="Observação do próximo item (opcional)"
          />

          <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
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

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {produtos
              .filter((p) => p.categoria === categoria)
              .map((p) => (
                <button
                  key={p.id}
                  onClick={() => lancar(p.id)}
                  disabled={!p.disponivel}
                  className="flex min-h-24 flex-col justify-between border border-[#B5A899] bg-[#E9E0D5] p-3 text-left transition hover:border-[#A66C48] hover:bg-[#DFD2C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1845C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="text-sm font-semibold text-[#38332F]">
                    {p.nome}

                    {!p.disponivel && (
                      <span className="mt-1 block text-xs text-[#A34F43]">
                        Indisponível
                      </span>
                    )}
                  </span>

                  <span className="mt-3 text-sm font-bold text-[#895337]">
                    {reais(p.preco_centavos)} +
                  </span>
                </button>
              ))}
          </div>
        </section>
      </main>

      <footer className="sticky bottom-0 border-t border-[#B5A899] bg-[#C9BFB3] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Botao className="w-full" onClick={aoVoltar}>
          Salvar e voltar
        </Botao>

        <p className="mt-2 text-center text-xs text-[#665D54]">
          Os itens são gravados automaticamente ao adicioná-los.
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
