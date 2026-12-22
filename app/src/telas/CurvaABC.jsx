import Cabecalho from "../componentes/Cabecalho";
import { Aviso, Cartao } from "../componentes/ui";
import { porcentagem, reais } from "../formatar";
import { descricaoDoPeriodo, usePainel } from "../usePainel";

const COR_DA_CLASSE = {
  A: "bg-[#A66C48] text-white border-[#895337]",
  B: "bg-[#D8C2A9] text-[#38332F] border-[#B5A899]",
  C: "bg-[#51463E] text-[#F0E7DC] border-[#38332F]",
};

const COR_DA_BARRA = {
  A: "bg-[#A66C48]",
  B: "bg-[#C49A75]",
  C: "bg-[#81766C]",
};

const DESCRICAO_CLASSE = {
  A: "Maior participação",
  B: "Participação intermediária",
  C: "Menor participação",
};

export default function CurvaABC({ periodo, aoVoltar }) {
  const { dados, erro, carregando } = usePainel(periodo);

  const resumo = dados?.abc.reduce(
    (acc, p) => {
      acc.quantidade++;
      acc.total += p.centavos;
      acc.classes[p.classe] = (acc.classes[p.classe] || 0) + 1;
      return acc;
    },
    { quantidade: 0, total: 0, classes: { A: 0, B: 0, C: 0 } },
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Curva ABC"
        subtitulo={descricaoDoPeriodo(periodo)}
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 p-4 sm:p-6">
        <div>
          <p className="text-sm font-medium text-[#A66C48]">
            Análise de desempenho
          </p>
          <h2 className="mt-1 text-xl font-bold text-[#38332F]">
            Importância dos produtos
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#665D54]">
            Identifique quais produtos representam a maior parte do faturamento
            e entenda onde estão concentrados seus resultados.
          </p>
        </div>

        {carregando && (
          <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-8 text-center">
            <p className="text-sm font-medium text-[#665D54]">
              Carregando análise...
            </p>
          </div>
        )}

        <Aviso>{erro}</Aviso>

        {dados && dados.abc.length === 0 && (
          <Cartao className="py-10 text-center">
            <h3 className="text-lg font-bold text-[#38332F]">
              Nenhum produto vendido
            </h3>
            <p className="mt-2 text-sm text-[#665D54]">
              Não há vendas registradas neste período para gerar a análise ABC.
            </p>
          </Cartao>
        )}

        {dados && dados.abc.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#51463E] bg-[#38332F] p-4 text-[#F0E7DC]">
                <p className="text-sm text-[#D4C2B0]">Faturamento analisado</p>
                <p className="mt-2 text-2xl font-bold">{reais(resumo.total)}</p>
                <p className="mt-1 text-xs text-[#C9BFB3]">
                  Soma dos valores dos produtos
                </p>
              </div>

              <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
                <p className="text-sm text-[#665D54]">Produtos analisados</p>
                <p className="mt-2 text-2xl font-bold text-[#38332F]">
                  {resumo.quantidade}
                </p>
                <p className="mt-1 text-xs text-[#665D54]">
                  Produtos com vendas no período
                </p>
              </div>
            </div>

            <section className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
              <div className="mb-4">
                <h3 className="font-bold text-[#38332F]">
                  Distribuição das categorias
                </h3>
                <p className="mt-1 text-sm text-[#665D54]">
                  Classificação dos produtos conforme sua contribuição para o
                  faturamento.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {["A", "B", "C"].map((classe) => (
                  <div
                    key={classe}
                    className="rounded-xl border border-[#C9BFB3] bg-[#F3EDE5] p-3"
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border font-bold ${COR_DA_CLASSE[classe]}`}
                    >
                      {classe}
                    </span>
                    <p className="mt-2 text-xl font-bold text-[#38332F]">
                      {resumo.classes[classe]}
                    </p>
                    <p className="text-xs text-[#665D54]">
                      {resumo.classes[classe] === 1 ? "produto" : "produtos"}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#38332F]">
                  Produtos por classificação
                </h3>
                <p className="mt-1 text-sm text-[#665D54]">
                  Ordenados conforme a participação acumulada no faturamento.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                {dados.abc.map((p) => (
                  <Cartao key={p.produto_id} className="p-4">
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-lg font-bold ${COR_DA_CLASSE[p.classe]}`}
                      >
                        {p.classe}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-[#38332F]">
                          {p.nome}
                        </p>
                        <p className="mt-1 text-xs text-[#665D54]">
                          {DESCRICAO_CLASSE[p.classe]}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-bold text-[#38332F]">
                          {reais(p.centavos)}
                        </p>
                        <p className="text-xs text-[#665D54]">
                          {p.quantidade} un.
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-[#665D54]">
                          Participação no faturamento
                        </span>
                        <span className="font-bold text-[#38332F]">
                          {porcentagem(p.percentual)}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-[#D2C7BA]">
                        <div
                          className={`h-full rounded-full ${COR_DA_BARRA[p.classe]}`}
                          style={{
                            width: `${Math.max(0, Math.min(100, p.percentual))}%`,
                          }}
                        />
                      </div>

                      <div className="mt-2 flex justify-between text-xs text-[#665D54]">
                        <span>Acumulado</span>
                        <span className="font-semibold">
                          {porcentagem(p.acumulado_percentual)}
                        </span>
                      </div>
                    </div>
                  </Cartao>
                ))}
              </div>
            </section>

            <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
              <h3 className="font-bold text-[#38332F]">
                Como interpretar a Curva ABC
              </h3>

              <div className="mt-3 flex flex-col gap-3 text-sm">
                {[
                  [
                    "A",
                    "Até 80% do faturamento",
                    "Produtos de maior importância.",
                  ],
                  [
                    "B",
                    "Até 95% do faturamento",
                    "Produtos de importância intermediária.",
                  ],
                  [
                    "C",
                    "Restante do faturamento",
                    "Produtos de menor participação.",
                  ],
                ].map(([classe, limite, descricao]) => (
                  <div key={classe} className="flex items-start gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-bold ${COR_DA_CLASSE[classe]}`}
                    >
                      {classe}
                    </span>
                    <div>
                      <p className="font-semibold text-[#38332F]">{limite}</p>
                      <p className="text-[#665D54]">{descricao}</p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-4 border-t border-[#C9BFB3] pt-3 text-xs leading-relaxed text-[#665D54]">
                Os valores consideram os itens antes da aplicação de descontos.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
