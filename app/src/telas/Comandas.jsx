import { useEffect, useState } from "react";
import { api } from "../api";
import { reais } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";

const FILTROS = ["Todas", "Mesa", "Nome", "Delivery"];
const TIPOS = ["MESA", "NOME", "DELIVERY"];

export default function Comandas({ usuario, aoAbrir, aoSair, aoCaixa }) {
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState("Todas");
  const [novo, setNovo] = useState(false);
  const [tipo, setTipo] = useState("MESA");
  const [identificador, setIdentificador] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    const ler = () =>
      api("/comandas")
        .then(setLista)
        .catch((e) => setErro(e.message));
    ler();
    const t = setInterval(ler, 5000);
    return () => clearInterval(t);
  }, []);

  async function criar() {
    setErro("");
    try {
      const c = await api("/comandas", {
        metodo: "POST",
        corpo: { tipo, identificador },
      });
      aoAbrir(c.id);
    } catch (e) {
      setErro(e.message);
    }
  }

  const visiveis = lista.filter(
    (c) => filtro === "Todas" || c.tipo === filtro.toUpperCase(),
  );

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Comandas abertas"
        subtitulo={`${usuario.nome} · ${usuario.nivel_acesso}`}
      />
      <main className="flex flex-1 flex-col gap-3 p-6">
        {erro && (
          <p className="rounded-xl border-2 border-red-800 bg-red-100 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

        <div className="flex gap-2 overflow-x-auto">
          {FILTROS.map((f) => (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className={`h-11 shrink-0 rounded-xl border-2 border-marrom px-4 font-bold ${filtro === f ? "bg-laranja" : "bg-bege"}`}
            >
              {f}
            </button>
          ))}
        </div>

        {visiveis.length === 0 && (
          <p className="py-6 text-center">Nenhuma comanda aberta.</p>
        )}
        {visiveis.map((c) => (
          <button
            key={c.id}
            onClick={() => aoAbrir(c.id)}
            className="rounded-2xl border border-bege bg-bege p-4 text-left"
          >
            <span className="flex justify-between text-lg font-bold">
              <span>{c.identificador}</span>
              <span>{reais(c.total_centavos)}</span>
            </span>
            <span className="text-sm">
              {c.itens} itens · {c.aberta_por}
            </span>
          </button>
        ))}

        {novo && (
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-marrom p-4">
            <div className="flex gap-2">
              {TIPOS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTipo(t)}
                  className={`h-11 flex-1 rounded-xl border-2 border-marrom font-bold ${tipo === t ? "bg-laranja" : "bg-bege"}`}
                >
                  {t === "MESA" ? "Mesa" : t === "NOME" ? "Nome" : "Delivery"}
                </button>
              ))}
            </div>
            <input
              value={identificador}
              onChange={(e) => setIdentificador(e.target.value)}
              placeholder={tipo === "MESA" ? "Ex.: Mesa 03" : "Ex.: Carlos"}
              className="h-12 rounded-xl border-2 border-marrom bg-white px-3 font-semibold"
            />
            <button
              onClick={criar}
              disabled={!identificador.trim()}
              className="h-12 rounded-2xl bg-laranja font-bold disabled:opacity-50"
            >
              Abrir comanda
            </button>
          </div>
        )}
      </main>

      <footer className="flex flex-col gap-2 border-t-2 border-bege p-4">
        <button
          onClick={() => setNovo((v) => !v)}
          className="h-14 rounded-2xl bg-laranja text-lg font-bold"
        >
          {novo ? "Fechar formulário" : "Nova comanda"}
        </button>
        {usuario.nivel_acesso === "ADMIN" && (
          <button
            onClick={aoCaixa}
            className="h-11 rounded-2xl border-2 border-marrom bg-bege font-bold"
          >
            Caixa
          </button>
        )}
        <button
          onClick={aoSair}
          className="h-11 rounded-2xl border-2 border-marrom bg-bege font-bold"
        >
          Sair
        </button>
      </footer>
    </div>
  );
}
