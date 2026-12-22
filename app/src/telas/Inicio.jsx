import Cabecalho from "../componentes/Cabecalho";
import { Botao } from "../componentes/ui";

const ITENS = [
  {
    id: "comandas",
    nome: "Comandas",
    descricao: "Atender clientes e lançar pedidos",
    principal: true,
  },
  {
    id: "caixa",
    nome: "Caixa",
    descricao: "Abertura, movimentações e fechamento",
    principal: true,
  },
  {
    id: "painel",
    nome: "Painel",
    descricao: "Acompanhar vendas e desempenho",
  },
  {
    id: "historico",
    nome: "Histórico",
    descricao: "Consultar atividades e operações",
  },
  {
    id: "produtos",
    nome: "Produtos",
    descricao: "Gerenciar cardápio e preços",
  },
  {
    id: "funcionarios",
    nome: "Funcionários",
    descricao: "Gerenciar acessos e PINs",
  },
];

export default function Inicio({ usuario, loja, aoIr, aoSair }) {
  const admin = usuario.nivel_acesso === "ADMIN";

  const itens = ITENS.filter(
    ({ id }) => admin || ["comandas", "caixa"].includes(id),
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#FFF8ED] text-[#422719]">
      <Cabecalho
        titulo="Comandaê"
        subtitulo={`${loja.nome} · ${usuario.nome}`}
      />

      <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <section className="mb-7">
          <p className="text-sm font-medium text-[#99745B]">
            Olá, {usuario.nome.split(" ")[0]}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#422719]">
            O que vamos fazer hoje?
          </h1>

          <p className="mt-2 text-sm text-[#99745B]">
            Selecione uma área para continuar.
          </p>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#99745B]">
              Menu principal
            </h2>

            <span className="text-xs text-[#99745B]">
              {itens.length} opções
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {itens.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => aoIr(item.id)}
                className={`flex min-h-32 flex-col justify-center rounded-2xl border-2 p-5 text-left shadow-sm transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C94E22] ${
                  item.principal
                    ? "border-[#D85A27] bg-[#D85A27] text-white hover:bg-[#BD461D]"
                    : "border-[#F0D9B9] bg-white text-[#422719] hover:border-[#E9A44B] hover:bg-[#FFF1D9]"
                }`}
              >
                <h3 className="text-lg font-bold">{item.nome}</h3>

                <p
                  className={`mt-2 text-sm leading-relaxed ${
                    item.principal ? "text-orange-100" : "text-[#99745B]"
                  }`}
                >
                  {item.descricao}
                </p>

                <span
                  className={`mt-3 text-sm font-semibold ${
                    item.principal ? "text-white" : "text-[#C94E22]"
                  }`}
                >
                  Acessar →
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="shrink-0 border-t border-[#F0D9B9] bg-[#FFF8ED] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Botao
          variante="secundario"
          className="h-12 w-full text-base"
          onClick={aoSair}
        >
          Sair da conta
        </Botao>
      </footer>
    </div>
  );
}
