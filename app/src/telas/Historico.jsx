import { useEffect, useState } from "react";
import { api } from "../api";
import Cabecalho from "../componentes/Cabecalho";
import { Botao, Cartao, Aviso, Chip } from "../componentes/ui";

const OPERACOES = [
  ["COMANDA_ABERTA", "Comanda aberta"],
  ["ITEM_ADICIONADO", "Item adicionado"],
  ["ITEM_CANCELADO", "Item cancelado"],
  ["PAGAMENTO_REGISTRADO", "Pagamento registrado"],
  ["DESCONTO_ALTERADO", "Desconto alterado"],
  ["COMANDA_FECHADA", "Comanda fechada"],
  ["PAGAMENTO_ESTORNADO", "Pagamento estornado"],
  ["VENDA_RAPIDA", "Venda rápida"],
];

const NOMES = Object.fromEntries(OPERACOES);

function dataHora(valor) {
  return new Date(valor).toLocaleString("pt-BR");
}

function dinheiro(centavos) {
  return (Number(centavos || 0) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function detalhes(atividade) {
  const dados = atividade.dados || {};
  const partes = [];

  const comandaId =
    dados.comanda_id ??
    (atividade.entidade === "COMANDA" ? atividade.entidade_id : null);

  if (comandaId) partes.push(`Comanda #${comandaId}`);

  if (dados.valor_centavos !== undefined) {
    partes.push(dinheiro(dados.valor_centavos));
  }

  if (dados.forma_pagamento) {
    partes.push(dados.forma_pagamento);
  } else if (dados.metodo) {
    partes.push(dados.metodo);
  }

  if (dados.motivo) partes.push(`Motivo: ${dados.motivo}`);

  return partes.join(" · ");
}

export default function Historico({ aoVoltar }) {
  const [atividades, setAtividades] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [pagina, setPagina] = useState(1);

  const [filtros, setFiltros] = useState({
    de: "",
    ate: "",
    usuario_id: "",
    acao: "",
    comanda_id: "",
  });

  const [consulta, setConsulta] = useState({});
  const [erro, setErro] = useState("");

  function alterarFiltro(campo, valor) {
    setFiltros((atual) => ({ ...atual, [campo]: valor }));
  }

  useEffect(() => {
    let ativo = true;

    async function buscar() {
      try {
        const parametros = new URLSearchParams({
          pagina: String(pagina),
          limite: "20",
        });

        Object.entries(consulta).forEach(([chave, valor]) => {
          if (valor) parametros.set(chave, valor);
        });

        const resultado = await api(`/historico?${parametros.toString()}`);

        if (!ativo) return;

        setAtividades(resultado.atividades);
        setTotal(resultado.total);
        setTotalPaginas(resultado.total_paginas);
        setErro("");
      } catch (e) {
        if (ativo) setErro(e.message);
      }
    }

    buscar();

    return () => {
      ativo = false;
    };
  }, [consulta, pagina]);

  useEffect(() => {
    let ativo = true;

    async function buscarFuncionarios() {
      try {
        const resultado = await api("/admin/usuarios");

        if (ativo) setFuncionarios(resultado);
      } catch (e) {
        if (ativo) setErro(e.message);
      }
    }

    buscarFuncionarios();

    return () => {
      ativo = false;
    };
  }, []);

  function aplicarFiltros() {
    if (filtros.de && filtros.ate && filtros.de > filtros.ate) {
      setErro("A data inicial não pode ser posterior à data final.");
      return;
    }

    setErro("");
    setPagina(1);
    setConsulta({ ...filtros });
  }

  function limparFiltros() {
    setFiltros({
      de: "",
      ate: "",
      usuario_id: "",
      acao: "",
      comanda_id: "",
    });

    setConsulta({});
    setPagina(1);
    setErro("");
  }

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Histórico e auditoria"
        subtitulo="Registro das operações do estabelecimento"
        aoVoltar={aoVoltar}
      />

      <main className="flex flex-1 flex-col gap-4 p-6">
        <Cartao>
          <h2 className="mb-3 text-lg font-bold">Filtros</h2>

          <div className="flex flex-col gap-3">
            <label className="text-sm font-semibold">
              Data inicial
              <input
                type="date"
                value={filtros.de}
                onChange={(e) => alterarFiltro("de", e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-borda bg-creme px-3"
              />
            </label>

            <label className="text-sm font-semibold">
              Data final
              <input
                type="date"
                value={filtros.ate}
                onChange={(e) => alterarFiltro("ate", e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-borda bg-creme px-3"
              />
            </label>

            <label className="text-sm font-semibold">
              Funcionário
              <select
                value={filtros.usuario_id}
                onChange={(e) => alterarFiltro("usuario_id", e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-borda bg-creme px-3"
              >
                <option value="">Todos os funcionários</option>
                {funcionarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold">
              Tipo de operação
              <select
                value={filtros.acao}
                onChange={(e) => alterarFiltro("acao", e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-borda bg-creme px-3"
              >
                <option value="">Todas as operações</option>
                {OPERACOES.map(([valor, nome]) => (
                  <option key={valor} value={valor}>
                    {nome}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold">
              Número da comanda
              <input
                type="number"
                min="1"
                value={filtros.comanda_id}
                onChange={(e) => alterarFiltro("comanda_id", e.target.value)}
                placeholder="Ex.: 12"
                className="mt-1 h-11 w-full rounded-xl border border-borda bg-creme px-3"
              />
            </label>

            <div className="flex gap-2">
              <Botao className="flex-1" onClick={aplicarFiltros}>
                Filtrar
              </Botao>

              <Botao
                variante="secundario"
                className="flex-1"
                onClick={limparFiltros}
              >
                Limpar
              </Botao>
            </div>
          </div>
        </Cartao>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Atividades</h2>
          <Chip>{total} registros</Chip>
        </div>

        {erro && <Aviso>{erro}</Aviso>}

        {atividades.length === 0 && !erro && (
          <Cartao>
            <p className="py-4 text-center">Nenhuma atividade encontrada.</p>
          </Cartao>
        )}

        {atividades.map((atividade) => (
          <Cartao key={atividade.id}>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  {NOMES[atividade.acao] || atividade.acao}
                </span>

                <span className="text-xs text-marrom/60">#{atividade.id}</span>
              </div>

              <p>{atividade.descricao}</p>

              <p className="text-sm font-semibold">
                Funcionário: {atividade.usuario_nome}
              </p>

              <p className="text-xs text-marrom/60">
                {dataHora(atividade.criado_em)}
              </p>

              {detalhes(atividade) && (
                <p className="border-t border-borda pt-2 text-sm">
                  {detalhes(atividade)}
                </p>
              )}
            </div>
          </Cartao>
        ))}

        {totalPaginas > 1 && (
          <div className="flex items-center justify-between gap-2 py-2">
            <Botao
              variante="secundario"
              disabled={pagina <= 1}
              onClick={() => setPagina((atual) => atual - 1)}
            >
              Anterior
            </Botao>

            <span className="text-sm font-semibold">
              {pagina} / {totalPaginas}
            </span>

            <Botao
              variante="secundario"
              disabled={pagina >= totalPaginas}
              onClick={() => setPagina((atual) => atual + 1)}
            >
              Próxima
            </Botao>
          </div>
        )}
      </main>
    </div>
  );
}
