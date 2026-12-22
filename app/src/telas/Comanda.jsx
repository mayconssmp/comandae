import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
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

export default function Comanda({ id, usuario, aoVoltar, aoFechar }) {
  const [comanda, setComanda] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [categoria, setCategoria] = useState(null);
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState("");
  const [cancelando, setCancelando] = useState(null);

  const recarregar = useCallback(
    () =>
      api(`/comandas/${id}`)
        .then(setComanda)
        .catch((e) => setErro(e.message)),
    [id],
  );

  useEffect(() => {
    recarregar();
  }, [recarregar]);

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

  if (!comanda) return <p className="p-6">Carregando...</p>;

  const grupos = agrupar(comanda.itens);
  const cancelados = comanda.itens.filter((i) => i.status === "CANCELADO");
  const categorias = [...new Set(produtos.map((p) => p.categoria))];

  const podeCancelar = (i) =>
    usuario.nivel_acesso === "ADMIN" ||
    String(i.lancado_por_id) === String(usuario.id);

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo={comanda.identificador}
        subtitulo={`Total ${reais(comanda.total_centavos)}`}
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-6">
        {erro && (
          <p className="rounded-xl border-2 border-red-800 bg-red-100 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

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
            Fechar conta · {reais(comanda.total_centavos)}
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


