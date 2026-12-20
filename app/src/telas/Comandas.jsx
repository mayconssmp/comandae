
import { useEffect, useState } from "react";
import { api } from "../api";
import { reais } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";

const FILTROS = ["Todas", "Mesa", "Nome", "Delivery"];
const TIPOS = ["MESA", "NOME", "DELIVERY"];

export default function Comandas({ usuario, aoAbrir, aoVoltar, aoSair }) {
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState("Todas");
  const [novo, setNovo] = useState(false);
  const [tipo, setTipo] = useState("MESA");
  const [identificador, setIdentificador] = useState("");
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);

  useEffect(() => {
    let ativo = true;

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

    const t = setInterval(ler, 5000);

    return () => {
      ativo = false;
      clearInterval(t);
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
          Number(c.total_centavos ?? 0) -
            Number(c.desconto_centavos ?? 0),
        ),
    );

  const valorPago = (c) => Number(c.pago_centavos ?? 0);

  const valorFalta = (c) =>
    Number(
      c.falta_centavos ??
        Math.max(0, valorDevido(c) - valorPago(c)),
    );

  const totalAberto = lista.reduce(
    (soma, c) => soma + valorDevido(c),
    0,
  );

  const totalPago = lista.reduce(
    (soma, c) => soma + valorPago(c),
    0,
  );

  const faltaReceber = lista.reduce(
    (soma, c) => soma + valorFalta(c),
    0,
  );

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
          ) :