import Cabecalho from "../componentes/Cabecalho";
import { Botao } from "../componentes/ui";

const ITENS = [
  ["comandas", "Comandas", "Atender e lançar itens", true],
  ["venda", "Venda rápida", "Balcão, pago na hora", true],
  ["caixa", "Caixa", "Abrir, resumo e fechar", true],
  ["painel", "Painel", "Vendas, picos e curva ABC", false],
  ["historico", "Histórico", "Auditoria e atividades", false],
  ["produtos", "Produtos", "Cardápio e preços", false],
  ["funcionarios", "Funcionários", "Acessos e PINs", false],
];

export default function Inicio({ usuario, loja, aoIr, aoSair }) {
  const admin = usuario.nivel_acesso === "ADMIN";

  const itens = ITENS.filter(
    ([id]) => admin || ["comandas", "venda", "caixa"].includes(id),
  );

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Comandaê"
        subtitulo={`${loja.nome} · ${usuario.nome}`}
      />

      <main className="grid flex-1 grid-cols-2 content-start gap-3 p-6">
        {itens.map(([id, nome, descricao, principal]) => (
          <button
            key={id}
            onClick={() => aoIr(id)}
            className={`flex h-32 flex-col justify-end rounded-3xl border p-4 text-left ${
              principal
                ? "border-laranja-escuro bg-laranja"
                : "border-borda bg-bege"
            }`}
          >
            <span className="text-xl font-bold">{nome}</span>
            <span className="text-sm">{descricao}</span>
          </button>
        ))}
      </main>

      <footer className="border-t-2 border-bege p-4">
        <Botao
          variante="secundario"
          className="h-12 w-full text-base"
          onClick={aoSair}
        >
          Sair
        </Botao>
      </footer>
    </div>
  );
}
