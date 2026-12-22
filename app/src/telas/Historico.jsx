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

const CORES_OPERACAO = {
  COMANDA_ABERTA: "bg-[#E4E9DC] text-[#526344]",
  ITEM_ADICIONADO: "bg-[#E4E9DC] text-[#526344]",
  ITEM_CANCELADO: "bg-[#F1DFDA] text-[#963F35]",
  PAGAMENTO_REGISTRADO: "bg-[#E4E9DC] text-[#526344]",
  DESCONTO_ALTERADO: "bg-[#E9E0D5] text-[#895337]",
  COMANDA_FECHADA: "bg-[#38332F] text-[#F0E7DC]",
  PAGAMENTO_ESTORNADO: "bg-[#F1DFDA] text-[#963F35]",
  VENDA_RAPIDA: "bg-[#D8C2A9] text-[#51463E]",
};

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

  const filtrosAtivos = Object.values(consulta).filter(Boolean).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Histórico e auditoria"
        subtitulo="Registro das operações do estabelecimento"
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 p-4 sm:p-6">
        <section>
          <p className="text-sm font-medium text-[#A66C48]">
            Controle e acompanhamento
          </p>
          <h2 className="mt-1 text-xl font-bold">Registro de atividades</h2>
          <p className="mt-1 text-sm text-[#665D54]">
            Consulte as operações realizadas, identifique responsáveis e
            acompanhe alterações no estabelecimento.
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#51463E] bg-[#38332F] p-4 text-[#F0E7DC]">
            <p className="text-sm text-[#D4C2B0]">Registros encontrados</p>
            <p className="mt-2 text-2xl font-bold">{total}</p>
            <p className="mt-1 text-xs text-[#C9BFB3]">
              Conforme os filtros aplicados
            </p>
          </div>

          <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
            <p className="text-sm text-[#665D54]">Página atual</p>
            <p className="mt-2 text-2xl font-bold text-[#38332F]">
              {totalPaginas ? `${pagina} / ${totalPaginas}` : "—"}
            </p>
            <p className="mt-1 text-xs text-[#665D54]">
              Até 20 registros por página
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#38332F]">
                Filtros de pesquisa
              </h3>
              <p className="mt-1 text-sm text-[#665D54]">
                Refine os registros que deseja consultar.
              </p>
            </div>

            {filtrosAtivos > 0 && (
              <span className="shrink-0 rounded-full bg-[#A66C48] px-3 py-1 text-xs font-bold text-white">
                {filtrosAtivos} ativos
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-semibold text-[#38332F]">
              Data inicial
              <input
                type="date"
                value={filtros.de}
                onChange={(e) => alterarFiltro("de", e.target.value)}
                className="mt-1 h-12 w-full rounded-xl border border-[#B5A899] bg-[#F3EDE5] px-3 text-[#38332F] outline-none transition focus:border-[#A66C48] focus:ring-2 focus:ring-[#D4A47F]"
              />
            </label>

            <label className="text-sm font-semibold text-[#38332F]">
              Data final
              <input
                type="date"
                value={filtros.ate}
                onChange={(e) => alterarFiltro("ate", e.target.value)}
                className="mt-1 h-12 w-full rounded-xl border border-[#B5A899] bg-[#F3EDE5] px-3 text-[#38332F] outline-none transition focus:border-[#A66C48] focus:ring-2 focus:ring-[#D4A47F]"
              />
            </label>

            <label className="text-sm font-semibold text-[#38332F]">
              Funcionário
              <select
                value={filtros.usuario_id}
                onChange={(e) => alterarFiltro("usuario_id", e.target.value)}
                className="mt-1 h-12 w-full rounded-xl border border-[#B5A899] bg-[#F3EDE5] px-3 text-[#38332F] outline-none transition focus:border-[#A66C48] focus:ring-2 focus:ring-[#D4A47F]"
              >
                <option value="">Todos os funcionários</option>
                {funcionarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold text-[#38332F]">
              Tipo de operação
              <select
                value={filtros.acao}
                onChange={(e) => alterarFiltro("acao", e.target.value)}
                className="mt-1 h-12 w-full rounded-xl border border-[#B5A899] bg-[#F3EDE5] px-3 text-[#38332F] outline-none transition focus:border-[#A66C48] focus:ring-2 focus:ring-[#D4A47F]"
              >
                <option value="">Todas as operações</option>
                {OPERACOES.map(([valor, nome]) => (
                  <option key={valor} value={valor}>
                    {nome}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold text-[#38332F]">
              Número da comanda
              <input
                type="number"
                min="1"
                value={filtros.comanda_id}
                onChange={(e) => alterarFiltro("comanda_id", e.target.value)}
                placeholder="Ex.: 12"
                className="mt-1 h-12 w-full rounded-xl border border-[#B5A899] bg-[#F3EDE5] px-3 text-[#38332F] outline-none transition placeholder:text-[#94877A] focus:border-[#A66C48] focus:ring-2 focus:ring-[#D4A47F]"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Botao className="flex-1" onClick={aplicarFiltros}>
              Aplicar filtros
            </Botao>

            <Botao
              variante="secundario"
              className="flex-1"
              onClick={limparFiltros}
            >
              Limpar filtros
            </Botao>
          </div>
        </section>

        {erro && <Aviso>{erro}</Aviso>}

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#38332F]">
                Atividades registradas
              </h2>
              <p className="text-sm text-[#665D54]">
                Operações mais recentes primeiro
              </p>
            </div>

            <Chip>{total} registros</Chip>
          </div>

          {atividades.length === 0 && !erro && (
            <Cartao className="border border-[#B5A899] bg-[#E9E0D5] py-10 text-center">
              <h3 className="font-bold text-[#38332F]">
                Nenhuma atividade encontrada
              </h3>
              <p className="mt-2 text-sm text-[#665D54]">
                Tente alterar os filtros para encontrar outros registros.
              </p>
            </Cartao>
          )}

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {atividades.map((atividade) => (
              <Cartao
                key={atividade.id}
                className="border border-[#B5A899] bg-[#E9E0D5] p-4 transition hover:border-[#A66C48]"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-bold ${
                          CORES_OPERACAO[atividade.acao] ||
                          "bg-[#DFD2C4] text-[#51463E]"
                        }`}
                      >
                        {NOMES[atividade.acao] || atividade.acao}
                      </span>

                      <p className="mt-2 text-xs font-medium text-[#94877A]">
                        Registro #{atividade.id}
                      </p>
                    </div>

                    <span className="shrink-0 text-right text-xs text-[#665D54]">
                      {dataHora(atividade.criado_em)}
                    </span>
                  </div>

                  <p className="font-medium leading-relaxed text-[#38332F]">
                    {atividade.descricao}
                  </p>

                  <div className="flex flex-col gap-1 border-t border-[#C9BFB3] pt-3">
                    <p className="text-sm text-[#665D54]">
                      <span className="font-semibold text-[#38332F]">
                        Funcionário:
                      </span>{" "}
                      {atividade.usuario_nome}
                    </p>

                    {detalhes(atividade) && (
                      <p className="break-words text-sm text-[#665D54]">
                        <span className="font-semibold text-[#38332F]">
                          Detalhes:
                        </span>{" "}
                        {detalhes(atividade)}
                      </p>
                    )}
                  </div>
                </div>
              </Cartao>
            ))}
          </div>
        </section>

        {totalPaginas > 1 && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-3">
            <Botao
              variante="secundario"
              disabled={pagina <= 1}
              onClick={() => setPagina((atual) => atual - 1)}
            >
              Anterior
            </Botao>

            <div className="text-center">
              <p className="text-xs text-[#665D54]">Página</p>
              <p className="text-sm font-bold text-[#38332F]">
                {pagina} de {totalPaginas}
              </p>
            </div>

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
