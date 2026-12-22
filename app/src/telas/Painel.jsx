import Cabecalho from "../componentes/Cabecalho";
import { Aviso, Cartao, Chip } from "../componentes/ui";
import { reais, reaisCompacto, reaisEnxuto, percentuais } from "../formatar";
import { PERIODOS, descricaoDoPeriodo, usePainel } from "../usePainel";

const FORMAS = [
  ["PIX", "PIX"],
  ["DINHEIRO", "Dinheiro"],
  ["DEBITO", "Débito"],
  ["CREDITO", "Crédito"],
];

const NOMES_DIAS = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
];

function blocosDeHorario(porHora) {
  const contagem = Array(12).fill(0);

  for (const { hora, comandas } of porHora) {
    contagem[Math.floor(hora / 2)] += comandas;
  }

  const usados = contagem.flatMap((n, i) => (n > 0 ? [i] : []));
  if (usados.length === 0) return [];

  let inicio = usados[0];
  let fim = usados[usados.length - 1];

  while (fim - inicio < 3) {
    if (fim < 11) fim += 1;
    else inicio -= 1;
  }

  return contagem.slice(inicio, fim + 1).map((comandas, i) => ({
    rotulo: `${(inicio + i) * 2}h`,
    comandas,
  }));
}

function Numero({ rotulo, valor, destaque = false }) {
  return (
    <div
      className={`flex min-w-0 flex-col justify-between gap-3 rounded-2xl border p-4 ${
        destaque
          ? "border-[#895337] bg-[#38332F] text-[#F0E7DC]"
          : "border-[#B5A899] bg-[#E9E0D5] text-[#38332F]"
      }`}
    >
      <span
        className={`text-xs font-medium ${
          destaque ? "text-[#D4A47F]" : "text-[#665D54]"
        }`}
      >
        {rotulo}
      </span>
      <span className="break-words text-xl font-bold leading-tight tracking-tight">
        {valor}
      </span>
    </div>
  );
}

function SemVendas() {
  return (
    <Cartao className="border border-[#B5A899] bg-[#E9E0D5] py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#38332F] text-2xl font-bold text-[#D4A47F]">
        —
      </div>
      <p className="mt-4 text-lg font-bold text-[#38332F]">
        Nenhuma venda neste período
      </p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-[#665D54]">
        Comandas fechadas e vendas rápidas aparecerão aqui quando houver
        movimentação.
      </p>
    </Cartao>
  );
}

function GraficoPicos({ titulo, dados }) {
  const maior = Math.max(1, ...dados.map((b) => b.comandas));
  const picos = dados.filter((b) => b.comandas === maior && b.comandas > 0);

  return (
    <Cartao className="border border-[#B5A899] bg-[#E9E0D5]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
            Desempenho
          </p>
          <h2 className="mt-1 text-base font-bold text-[#38332F]">{titulo}</h2>
        </div>
        <span className="rounded-lg bg-[#38332F] px-3 py-1.5 text-xs font-semibold text-[#D4A47F]">
          {dados.length} períodos
        </span>
      </div>

      {picos.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#C7A88F] bg-[#DFD2C4] p-3">
          <p className="text-xs font-medium text-[#665D54]">Maior movimento</p>
          <p className="mt-1 font-bold text-[#895337]">
            {picos.map((p) => p.rotulo).join(" e ")}
            <span className="ml-2 text-sm font-medium text-[#665D54]">
              ({maior} {maior === 1 ? "comanda" : "comandas"})
            </span>
          </p>
        </div>
      )}

      <div
        role="img"
        aria-label={`${titulo}: ${dados
          .map((b) => `${b.rotulo}, ${b.comandas} comandas`)
          .join("; ")}`}
        className="mt-5 overflow-x-auto pb-2"
      >
        <div className={dados.length > 14 ? "min-w-[620px]" : "min-w-0"}>
          <div className="flex h-32 items-end gap-1.5">
            {dados.map((b) => (
              <div
                key={b.rotulo}
                title={`${b.rotulo}: ${b.comandas} comandas`}
                className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
                style={{ height: "100%" }}
              >
                {b.comandas > 0 && (
                  <span className="text-[10px] font-bold text-[#665D54]">
                    {b.comandas}
                  </span>
                )}

                <div
                  style={{
                    height: `${
                      b.comandas > 0
                        ? Math.max(5, (b.comandas / maior) * 100)
                        : 2
                    }%`,
                  }}
                  className={`w-full rounded-t-md transition-all ${
                    b.comandas === 0
                      ? "bg-[#C7BBAE]"
                      : b.comandas === maior
                        ? "bg-[#A66C48]"
                        : "bg-[#51463E]"
                  }`}
                />
              </div>
            ))}
          </div>

          <div className="mt-2 flex gap-1.5 border-t border-[#B5A899] pt-2">
            {dados.map((b) => (
              <span
                key={b.rotulo}
                className="min-w-0 flex-1 text-center text-[10px] font-semibold text-[#665D54]"
              >
                {b.rotulo}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Cartao>
  );
}

function Pagamentos({ dados }) {
  const valores = FORMAS.map(([chave]) => dados.por_forma[chave] ?? 0);
  const pcts = percentuais(valores);

  return (
    <Cartao className="border border-[#B5A899] bg-[#E9E0D5]">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
          Financeiro
        </p>
        <h2 className="mt-1 text-base font-bold text-[#38332F]">
          Formas de pagamento
        </h2>
      </div>

      <div className="flex h-2.5 overflow-hidden rounded-full bg-[#C7BBAE]">
        {valores.map((valor, i) => (
          <div
            key={FORMAS[i][0]}
            style={{ width: `${pcts[i]}%` }}
            className={`h-full ${
              i === 0
                ? "bg-[#A66C48]"
                : i === 1
                  ? "bg-[#51463E]"
                  : i === 2
                    ? "bg-[#92765E]"
                    : "bg-[#C1845C]"
            }`}
          />
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {FORMAS.map(([chave, nome], i) => (
          <div key={chave} className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`h-3 w-3 shrink-0 rounded-sm ${
                  i === 0
                    ? "bg-[#A66C48]"
                    : i === 1
                      ? "bg-[#51463E]"
                      : i === 2
                        ? "bg-[#92765E]"
                        : "bg-[#C1845C]"
                }`}
              />
              <span className="text-sm font-medium text-[#51463E]">{nome}</span>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="text-sm text-[#665D54]">
                {reais(valores[i])}
              </span>
              <span className="w-10 text-right text-sm font-bold text-[#38332F]">
                {pcts[i]}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </Cartao>
  );
}

function Resultados({ dados, periodo, aoAbrirAbc }) {
  let tituloPicos;
  let dadosPicos;

  if (periodo === "hoje") {
    tituloPicos = "Horários de pico";
    dadosPicos = blocosDeHorario(dados.por_hora);
  } else if (periodo === "semana") {
    tituloPicos = "Movimento por dia da semana";
    dadosPicos = NOMES_DIAS.map((nome, i) => ({
      rotulo: nome,
      comandas:
        dados.por_dia.find((d) => Number(d.dia) === i + 1)?.comandas ?? 0,
    }));
  } else {
    tituloPicos = "Movimento por dia do mês";
    dadosPicos = dados.por_dia.map((d) => ({
      rotulo: String(d.data).slice(0, 2),
      comandas: d.comandas,
    }));
  }

  return (
    <>
      <section>
        <div className="mb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
            Resumo financeiro
          </p>
          <h2 className="mt-1 text-lg font-bold text-[#38332F]">
            Resultado do período
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Numero
            rotulo="Faturamento"
            valor={reaisCompacto(dados.faturamento_centavos)}
            destaque
          />
          <Numero rotulo="Comandas" valor={dados.comandas} />
          <Numero
            rotulo="Ticket médio"
            valor={reaisEnxuto(dados.ticket_medio_centavos)}
          />
        </div>
      </section>

      <Pagamentos dados={dados} />

      <GraficoPicos titulo={tituloPicos} dados={dadosPicos} />

      <button
        onClick={aoAbrirAbc}
        className="group rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 text-left transition hover:border-[#A66C48] hover:bg-[#DFD2C4] active:scale-[0.99]"
      >
        <span className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#A66C48]">
              Desempenho dos produtos
            </span>
            <b className="mt-1 block text-base text-[#38332F]">Curva ABC</b>
          </span>
          <span className="rounded-xl bg-[#38332F] px-3 py-2 text-sm font-bold text-[#F0E7DC] transition group-hover:bg-[#895337]">
            Ver todos →
          </span>
        </span>

        <div className="mt-4 flex flex-col gap-3">
          {dados.abc.slice(0, 3).map((p) => (
            <div key={p.produto_id}>
              <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-medium text-[#51463E]">
                  <span className="font-bold text-[#A66C48]">{p.classe}</span>
                  {" · "}
                  {p.nome}
                </span>
                <b className="shrink-0 text-[#38332F]">
                  {Math.round(p.percentual)}%
                </b>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#C7BBAE]">
                <div
                  className="h-full rounded-full bg-[#A66C48]"
                  style={{
                    width: `${Math.min(100, Math.max(0, p.percentual))}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </button>
    </>
  );
}

export default function Painel({
  periodo,
  aoMudarPeriodo,
  aoAbrirAbc,
  aoVoltar,
}) {
  const { dados, erro, carregando } = usePainel(periodo);

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Painel"
        subtitulo="Visão do dono"
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        <section className="rounded-2xl border border-[#51463E] bg-[#38332F] p-4 text-[#F0E7DC] shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D4A47F]">
            Acompanhamento
          </p>
          <h2 className="mt-1 text-xl font-bold">
            Desempenho do estabelecimento
          </h2>
          <p className="mt-1 text-sm text-[#C9BFB3]">
            Acompanhe as vendas e os resultados do seu negócio.
          </p>
        </section>

        <section>
          <div
            role="group"
            aria-label="Período"
            className="grid grid-cols-3 gap-2 rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-1.5"
          >
            {PERIODOS.map(([id, nome]) => (
              <Chip
                key={id}
                ativo={id === periodo}
                aria-pressed={id === periodo}
                onClick={() => aoMudarPeriodo(id)}
                className="w-full"
              >
                {nome}
              </Chip>
            ))}
          </div>

          <p className="mt-3 text-center text-xs font-medium text-[#665D54]">
            {descricaoDoPeriodo(periodo)}
          </p>
        </section>

        {carregando && (
          <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-8 text-center">
            <p className="font-semibold text-[#51463E]">
              Carregando indicadores...
            </p>
          </div>
        )}

        <Aviso>{erro}</Aviso>

        {dados &&
          (dados.comandas === 0 ? (
            <SemVendas />
          ) : (
            <Resultados
              dados={dados}
              periodo={periodo}
              aoAbrirAbc={aoAbrirAbc}
            />
          ))}
      </main>
    </div>
  );
}
