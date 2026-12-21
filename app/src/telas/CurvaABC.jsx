import Cabecalho from "../componentes/Cabecalho";
import { Aviso, Cartao } from "../componentes/ui";
import { porcentagem, reais } from "../formatar";
import { descricaoDoPeriodo, usePainel } from "../usePainel";

const COR_DA_CLASSE = {
  A: "bg-laranja",
  B: "bg-creme",
  C: "bg-white",
};

export default function CurvaABC({ periodo, aoVoltar }) {
  const { dados, erro, carregando } = usePainel(periodo);

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Curva ABC"
        subtitulo={descricaoDoPeriodo(periodo)}
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-6">
        {carregando && <p className="py-6 text-center">Carregando...</p>}
        <Aviso>{erro}</Aviso>

        {dados && dados.abc.length === 0 && (
          <Cartao className="py-8 text-center">
            <p className="text-lg font-bold">Nenhum produto vendido neste período</p>
          </Cartao>
        )}

        {dados && dados.abc.length > 0 && (
          <>
            <p className="text-sm text-suave">
              A: produtos que juntos fazem até 80% do faturamento. B: até 95%. C: o
              restante. Valores dos itens, antes de descontos.
            </p>
            <ul className="flex flex-col gap-2">
              {dados.abc.map((p) => (
                <li
                  key={p.produto_id}
                  className="flex items-center gap-3 rounded-2xl border border-borda bg-bege p-3"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-marrom text-lg font-bold ${COR_DA_CLASSE[p.classe]}`}
                  >
                    {p.classe}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{p.nome}</span>
                    <span className="block text-sm text-suave">
                      {p.quantidade} un. · {reais(p.centavos)}
                    </span>
                  </span>
                  <span className="text-right">
                    <b className="block">{porcentagem(p.percentual)}</b>
                    <span className="block text-xs text-suave">
                      acum. {porcentagem(p.acumulado_percentual)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
