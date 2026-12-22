import { useEffect, useState } from "react";
import { api } from "../api";
import { conectarSocket } from "../socket";
import { reais } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";

const FILTROS = ["Todas", "Mesa", "Nome", "Delivery"];
const TIPOS = ["MESA", "NOME", "DELIVERY"];

export default function Comandas({
  usuario,
  aoAbrir,
  aoVoltar,
  aoSair,
  aoVendaRapida,
}) {
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState("Todas");
  const [novo, setNovo] = useState(false);
  const [tipo, setTipo] = useState("MESA");
  const [identificador, setIdentificador] = useState("");
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);

  useEffect(() => {
    let ativo = true;
    const socket = conectarSocket();

    const ler = async () => {
      try {
        const dados = await api("/comandas");

        if (ativo) {
          setLista(dados);
          setErro("");
        }
      } catch (e) {
        if (ativo) setErro(e.message);
      }
    };

    ler();

    if (socket) {
      socket.on("comandas:atualizar", ler);
      socket.on("connect", ler);
    }

    return () => {
      ativo = false;

      if (socket) {
        socket.off("comandas:atualizar", ler);
        socket.off("connect", ler);
      }
    };
  }, []);

  async function criar() {
    if (!identificador.trim() || criando) return;

    setErro("");
    setCriando(true);

    try {
      const c = await api("/comandas", {
        metodo: "POST",
        corpo: { tipo, identificador: identificador.trim() },
      });

      aoAbrir(c.id);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCriando(false);
    }
  }

  const visiveis = lista.filter(
    (c) => filtro === "Todas" || c.tipo === filtro.toUpperCase(),
  );

  const valorDevido = (c) =>
    Number(
      c.a_pagar_centavos ??
        Math.max(
          0,
          Number(c.total_centavos ?? 0) - Number(c.desconto_centavos ?? 0),
        ),
    );

  const valorPago = (c) => Number(c.pago_centavos ?? 0);

  const valorFalta = (c) =>
    Number(c.falta_centavos ?? Math.max(0, valorDevido(c) - valorPago(c)));

  const totalAberto = lista.reduce((soma, c) => soma + valorDevido(c), 0);
  const totalPago = lista.reduce((soma, c) => soma + valorPago(c), 0);
  const faltaReceber = lista.reduce((soma, c) => soma + valorFalta(c), 0);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-creme text-marrom">
      <Cabecalho
        titulo="Comandas abertas"
        subtitulo={`${usuario.nome} · ${usuario.nivel_acesso}`}
        aoVoltar={aoVoltar}
      />

      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-bege bg-white p-4 shadow-sm">
            <p className="text-sm text-marrom/70">Comandas abertas</p>
            <p className="mt-1 text-2xl font-bold">{lista.length}</p>
          </div>

          <div className="rounded-2xl border border-bege bg-white p-4 shadow-sm">
            <p className="text-sm text-marrom/70">Valor total a pagar</p>
            <p className="mt-1 text-xl font-bold">{reais(totalAberto)}</p>
          </div>

          <div className="rounded-2xl border border-bege bg-white p-4 shadow-sm">
            <p className="text-sm text-marrom/70">Já recebido</p>
            <p className="mt-1 text-xl font-bold text-green-800">
              {reais(totalPago)}
            </p>
          </div>

          <div className="rounded-2xl border border-bege bg-white p-4 shadow-sm">
            <p className="text-sm text-marrom/70">Valor em aberto</p>
            <p className="mt-1 text-xl font-bold text-red-800">
              {reais(faltaReceber)}
            </p>
          </div>
        </div>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Filtrar comandas</h2>
            <span className="text-xs text-marrom/60">
              {visiveis.length} encontrada(s)
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTROS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltro(f)}
                aria-pressed={filtro === f}
                className={`h-11 shrink-0 rounded-xl border-2 border-marrom px-4 font-bold transition ${
                  filtro === f ? "bg-laranja" : "bg-white active:bg-bege"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </section>

        {erro && (
          <p className="rounded-xl border-2 border-red-800 bg-red-100 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

        <section className="flex flex-col gap-3">
          {visiveis.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-bege bg-white/50 px-4 py-10 text-center">
              <p className="text-3xl">📋</p>
              <p className="mt-3 font-bold">Nenhuma comanda encontrada</p>
              <p className="mt-1 text-sm text-marrom/60">
                {filtro === "Todas"
                  ? "Abra uma nova comanda para começar."
                  : "Não existem comandas abertas neste filtro."}
              </p>
            </div>
          ) : (
            visiveis.map((c) => {
              const total = valorDevido(c);
              const pago = valorPago(c);
              const falta = valorFalta(c);

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => aoAbrir(c.id)}
                  className="w-full rounded-2xl border border-bege bg-white p-4 text-left shadow-sm transition active:scale-[0.99] active:bg-bege"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold">
                        {c.identificador}
                      </p>
                      <p className="mt-1 text-xs text-marrom/60">
                        {c.tipo === "MESA"
                          ? "Mesa"
                          : c.tipo === "NOME"
                            ? "Por nome"
                            : "Delivery"}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-lg font-bold">{reais(total)}</p>
                      <p className="text-xs text-marrom/60">
                        {c.itens} {c.itens === 1 ? "item" : "itens"}
                      </p>
                    </div>
                  </div>

                  {Number(c.desconto_centavos ?? 0) > 0 && (
                    <div className="mt-2 flex justify-between text-sm">
                      <span className="text-marrom/70">Desconto</span>
                      <strong>{reais(Number(c.desconto_centavos))}</strong>
                    </div>
                  )}

                  <div className="mt-3 space-y-1 border-t border-bege pt-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-marrom/70">Já pago</span>
                      <strong className="text-green-800">{reais(pago)}</strong>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-marrom/70">Falta pagar</span>
                      <strong
                        className={
                          falta > 0 ? "text-red-800" : "text-green-800"
                        }
                      >
                        {reais(falta)}
                      </strong>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-bege pt-3">
                    <span className="text-xs text-marrom/60">
                      Aberta por: {c.aberta_por}
                    </span>
                    <span className="text-sm font-bold text-marrom">
                      Abrir →
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </section>

        {novo && (
          <section className="rounded-2xl border-2 border-marrom bg-white p-4 shadow-sm">
            <h2 className="mb-1 text-lg font-bold">Nova comanda</h2>
            <p className="mb-4 text-sm text-marrom/60">
              Escolha o tipo e informe a identificação.
            </p>

            <div className="mb-3 grid grid-cols-3 gap-2">
              {TIPOS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTipo(t)}
                  aria-pressed={tipo === t}
                  className={`min-h-11 rounded-xl border-2 border-marrom px-2 text-sm font-bold ${
                    tipo === t ? "bg-laranja" : "bg-bege"
                  }`}
                >
                  {t === "MESA" ? "Mesa" : t === "NOME" ? "Nome" : "Delivery"}
                </button>
              ))}
            </div>

            <label className="mb-2 block text-sm font-bold">
              {tipo === "MESA"
                ? "Identificação da mesa"
                : tipo === "NOME"
                  ? "Nome do cliente"
                  : "Identificação do delivery"}
            </label>

            <input
              value={identificador}
              onChange={(e) => setIdentificador(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") criar();
              }}
              placeholder={
                tipo === "MESA"
                  ? "Ex.: Mesa 03"
                  : tipo === "NOME"
                    ? "Ex.: Carlos"
                    : "Ex.: Pedido 25"
              }
              className="h-12 w-full rounded-xl border-2 border-marrom bg-creme px-3 font-semibold outline-none focus:ring-2 focus:ring-laranja"
            />

            <button
              type="button"
              onClick={criar}
              disabled={!identificador.trim() || criando}
              className="mt-3 h-12 w-full rounded-xl bg-laranja font-bold disabled:opacity-50"
            >
              {criando ? "Abrindo..." : "Abrir comanda"}
            </button>
          </section>
        )}
      </main>

      <footer className="shrink-0 border-t-2 border-bege bg-creme p-4">
        <div className="flex flex-col gap-2">
          {aoVendaRapida && (
            <button
              type="button"
              onClick={aoVendaRapida}
              className="h-14 w-full rounded-2xl border-2 border-marrom bg-white text-lg font-bold shadow-sm active:bg-bege"
            >
              ⚡ Venda rápida
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setNovo((v) => !v);
              setErro("");
            }}
            className="h-14 w-full rounded-2xl bg-laranja text-lg font-bold shadow-sm"
          >
            {novo ? "Fechar formulário" : "+ Nova comanda"}
          </button>

          {aoSair && (
            <button
              type="button"
              onClick={aoSair}
              className="mt-1 h-11 w-full rounded-2xl border-2 border-marrom bg-bege font-bold"
            >
              Sair
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
