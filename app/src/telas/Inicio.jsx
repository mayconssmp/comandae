import Cabecalho from "../componentes/Cabecalho";
import { Botao } from "../componentes/ui";

const ITENS = [
  {
    id: "comandas",
    nome: "Comandas",
    descricao: "Atender clientes e lançar pedidos",
    icone: "clipboard-list",
    principal: true,
  },
  {
    id: "caixa",
    nome: "Caixa",
    descricao: "Abertura, movimentações e fechamento",
    icone: "wallet",
    principal: true,
  },
  {
    id: "painel",
    nome: "Painel",
    descricao: "Acompanhar vendas e desempenho",
    icone: "chart-no-axes-combined",
  },
  {
    id: "historico",
    nome: "Histórico",
    descricao: "Consultar atividades e operações",
    icone: "history",
  },
  {
    id: "produtos",
    nome: "Produtos",
    descricao: "Gerenciar cardápio e preços",
    icone: "utensils",
  },
  {
    id: "funcionarios",
    nome: "Funcionários",
    descricao: "Gerenciar acessos e PINs",
    icone: "users",
  },
];

export default function Inicio({ usuario, loja, aoIr, aoSair }) {
  const admin = usuario.nivel_acesso === "ADMIN";

  const itens = ITENS.filter(
    ({ id }) => admin || ["comandas", "caixa"].includes(id),
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-fundo text-tinta">
      <Cabecalho
        titulo="Comandaê"
        subtitulo={`${loja.nome} · ${usuario.nome}`}
      />

      <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <section className="mb-6">
          <p className="text-sm font-medium text-mudo">
            Olá, {usuario.nome.split(" ")[0]}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            O que vamos fazer hoje?
          </h1>

          <p className="mt-1 text-sm text-mudo">
            Acesse uma das áreas do estabelecimento.
          </p>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-mudo">
              Menu principal
            </h2>

            <span className="text-xs text-mudo">{itens.length} opções</span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {itens.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => aoIr(item.id)}
                className={`group flex min-h-36 flex-col items-start justify-between rounded-2xl border p-4 text-left transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque ${
                  item.principal
                    ? "border-destaque/30 bg-cartao"
                    : "border-linha bg-cartao"
                }`}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span
                    className={`flex size-11 items-center justify-center rounded-xl ${
                      item.principal
                        ? "bg-destaque/10 text-destaque"
                        : "bg-fundo text-tinta"
                    }`}
                  >
                    <icon name={item.icone} size="xl" />
                  </span>

                  <span className="mt-1 text-lg text-mudo transition-transform group-active:translate-x-0.5">
                    →
                  </span>
                </div>

                <div className="mt-5">
                  <h3 className="text-base font-bold">{item.nome}</h3>

                  <p className="mt-1 text-xs leading-relaxed text-mudo">
                    {item.descricao}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="shrink-0 border-t border-linha bg-fundo p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
