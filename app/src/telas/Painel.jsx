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

  return contagem
    .slice(inicio, fim + 1)
    .map((comandas, i) => ({ rotulo: `${(inicio + i) * 2}h`, comandas }));
}

function Numero({ rotulo, valor, className = "" }) {
  return (
    <div
      className={`flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-borda bg-bege p-3 ${className}`}
    >
      <span className="text-xs">{rotulo}</span>
      <span className="whitespace-nowrap text-base font-bold leading-tight">
        {valor}
      </span>
    </div>
  );
}

function SemVendas() {
  return (
    <Cartao className="py-8 text-center">
      <p className="text-lg font-bold">Nenhuma venda neste período</p>
      <p className="mt-1 text-sm text-suave">
        Comandas fechadas e vendas rápidas aparecem aqui.
      </p>
    </Cartao>
  );
}

function GraficoPicos({ titulo, dados }) {
  const maior = Math.max(1, ...dados.map((b) => b.comandas));
  const picos = dados.filter((b) => b.comandas === maior && b.comandas > 0);

  return (
    <Cartao>
      <h2 className="font-bold">{titulo}</h2>

      {picos.length > 0 && (
        <p className="text-sm text-suave">
          Maior movimento: {picos.map((p) => p.rotulo).join(" e ")} ({maior}{" "}
          {maior === 1 ? "comanda" : "comandas"})
        </p>
      )}

      <div
        role="img"
        aria-label={`${titulo}: ${dados
          .map((b) => `${b.rotulo}, ${b.comandas} comandas`)
          .join("; ")}`}
        className="mt-4"
      >
        <div className="flex h-24 items-end gap-1.5">
          {dados.map((b) => (
            <div
              key={b.rotulo}
              title={`${b.rotulo}: ${b.comandas} comandas`}
              style={{
                height: `${b.comandas > 0 ? Math.max(5, (b.comandas / maior) * 100) : 0}%`,
              }}
              className={`min-w-0 flex-1 rounded-t-lg ${
                b.comandas === 0
                  ? "bg-borda"
                  : b.comandas === maior
                    ? "bg-laranja-escuro"
                    : "bg-marrom"
              }`}
            />
          ))}
        </div>

        <div className="mt-1 flex gap-1.5">
          {dados.map((b) => (
            <span
              key={b.rotulo}
              className="min-w-0 flex-1 text-center text-[10px]"
            >
              {b.rotulo}
            </span>
          ))}
        </div>
      </div>
    </Cartao>
  );
}

function Resultados({ dados, periodo, aoAbrirAbc }) {
  const valores = FORMAS.map(([chave]) => dados.por_forma[chave]);
  const pcts = percentuais(valores);

  let tituloPicos;
  let dadosPicos;

  if (periodo === "hoje") {
    tituloPicos = "Horários de pico";
    dadosPicos = blocosDeHorario(dados.por_hora);
  } else if (periodo === "semana") {
    tituloPicos = "Movimento por dia da semana";
    dadosPicos = NOMES_DIAS.map((nome, i) => ({
      rotulo: nome,
      comandas: dados.por_dia.find((d) => d.dia === i + 1)?.comandas ?? 0,
    }));
  } else {
    tituloPicos = "Movimento por dia do mês";
    dadosPicos = dados.por_dia.map((d) => ({
      rotulo: d.data,
      comandas: d.comandas,
    }));
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2 min-[385px]:grid-cols-[1.5fr_1fr_1.25fr]">
        <Numero
          rotulo="Faturamento"
          valor={reaisCompacto(dados.faturamento_centavos)}
          className="col-span-2 min-[385px]:col-span-1"
        />
        <Numero rotulo="Comandas" valor={dados.comandas} />
        <Numero
          rotulo="Ticket médio"
          valor={reaisEnxuto(dados.ticket_medio_centavos)}
        />
      </div>

      <Cartao>
        <h2 className="mb-1 font-bold">Forma de pagamento</h2>
        {FORMAS.map(([chave, nome], i) => (
          <p key={chave} className="flex items-baseline justify-between">
            <span>{nome}</span>
            <span>
              <span className="mr-3 text-sm text-suave">
                {reais(valores[i])}
              </span>
              <b className="inline-block w-11 text-right">{pcts[i]}%</b>
            </span>
          </p>
        ))}
      </Cartao>

      <GraficoPicos titulo={tituloPicos} dados={dadosPicos} />

      <button
        onClick={aoAbrirAbc}
        className="rounded-2xl border border-borda bg-bege p-4 text-left"
      >
        <span className="flex items-center justify-between">
          <b>Curva ABC</b>
          <span className="text-sm font-bold underline">Ver todos ›</span>
        </span>
        {dados.abc.slice(0, 3).map((p) => (
          <span key={p.produto_id} className="flex justify-between">
            <span className="min-w-0 truncate pr-3">
              {p.classe} · {p.nome}
            </span>
            <b>{Math.round(p.percentual)}%</b>
          </span>
        ))}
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
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Painel"
        subtitulo="Visão do dono"
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-3 p-6">
        <div
          role="group"
          aria-label="Período"
          className="grid grid-cols-3 gap-2"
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

        <p className="text-center text-sm text-suave">
          {descricaoDoPeriodo(periodo)}
        </p>

        {carregando && <p className="py-6 text-center">Carregando...</p>}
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
