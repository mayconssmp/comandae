import { useEffect, useState } from "react";
import { api } from "../api";
import { conectarSocket } from "../socket";
import { reais } from "../formatar";
import Cabecalho from "../componentes/Cabecalho";
import { Modal } from "../componentes/modal";
import { Aviso, Botao, Campo, Cartao, Chip } from "../componentes/ui";

const FILTROS = ["Todas", "Mesa", "Nome", "Delivery"];

const TIPOS = [
  ["MESA", "Mesa"],
  ["NOME", "Nome"],
  ["DELIVERY", "Delivery"],
];

const ROTULOS = {
  MESA: "Mesa",
  NOME: "Por nome",
  DELIVERY: "Delivery",
};

const CAMPO = {
  MESA: ["Identificação da mesa", "Ex.: Mesa 03"],
  NOME: ["Nome do cliente", "Ex.: Carlos"],
  DELIVERY: ["Identificação do delivery", "Ex.: Pedido 25"],
};

export default function Comandas({
  usuario,
  aoAbrir,
  aoVoltar,
  aoSair,
  aoVendaRapida,
}) {
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState("Todas");
  const [novo, setNovo] = useState(false);
  const [tipo, setTipo] = useState("MESA");
  const [identificador, setIdentificador] = useState("");
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);
  const [excluindo, setExcluindo] = useState(null);

  const administrador = usuario.nivel_acesso === "ADMIN";

  useEffect(() => {
    let ativo = true;
    const socket = conectarSocket();

    const ler = async () => {
      try {
        const dados = await api("/comandas");

        if (ativo) {
          setLista(dados);
          setErro("");
        }
      } catch (e) {
        if (ativo) setErro(e.message);
      }
    };

    ler();

    if (socket) {
      socket.on("comandas:atualizar", ler);
      socket.on("connect", ler);
    }

    return () => {
      ativo = false;

      if (socket) {
        socket.off("comandas:atualizar", ler);
        socket.off("connect", ler);
      }
    };
  }, []);

  function abrirNovo() {
    setErro("");
    setIdentificador("");
    setTipo("MESA");
    setNovo(true);
  }

  function fecharNovo() {
    setNovo(false);
    setErro("");
  }

  async function criar() {
    if (!identificador.trim() || criando) return;

    setErro("");
    setCriando(true);

    try {
      const c = await api("/comandas", {
        metodo: "POST",
        corpo: { tipo, identificador: identificador.trim() },
      });

      aoAbrir(c.id);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCriando(false);
    }
  }

  async function excluir(c) {
    if (excluindo !== null) return;

    const confirmar = window.confirm(
      `Deseja realmente excluir a comanda "${c.identificador}"?\n\nEssa ação não poderá ser desfeita.`,
    );

    if (!confirmar) return;

    setErro("");
    setExcluindo(c.id);

    try {
      await api(`/comandas/${c.id}`, {
        metodo: "DELETE",
      });

      setLista((atual) => atual.filter((item) => item.id !== c.id));
    } catch (e) {
      setErro(e.message);
    } finally {
      setExcluindo(null);
    }
  }

  const visiveis = lista.filter(
    (c) => filtro === "Todas" || c.tipo === filtro.toUpperCase(),
  );

  const valorDevido = (c) =>
    Number(
      c.a_pagar_centavos ??
        Math.max(
          0,
          Number(c.total_centavos ?? 0) - Number(c.desconto_centavos ?? 0),
        ),
    );

  const valorPago = (c) => Number(c.pago_centavos ?? 0);

  const valorFalta = (c) =>
    Number(c.falta_centavos ?? Math.max(0, valorDevido(c) - valorPago(c)));

  const totalAberto = lista.reduce((soma, c) => soma + valorDevido(c), 0);
  const totalPago = lista.reduce((soma, c) => soma + valorPago(c), 0);
  const faltaReceber = lista.reduce((soma, c) => soma + valorFalta(c), 0);

  const [rotuloCampo, exemplo] = CAMPO[tipo];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Comandas"
        subtitulo={`${usuario.nome} · ${usuario.nivel_acesso}`}
        aoVoltar={aoVoltar}
      />

      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <section className="grid grid-cols-2 gap-3">
          <Cartao className="border-[#B5A899] bg-[#E9E0D5] p-3">
            <p className="text-sm font-medium text-[#665D54]">
              Comandas abertas
            </p>
            <p className="mt-1 text-2xl font-bold text-[#38332F]">
              {lista.length}
            </p>
          </Cartao>

          <Cartao className="border-[#B5A899] bg-[#E9E0D5] p-3">
            <p className="text-sm font-medium text-[#665D54]">Total a pagar</p>
            <p className="mt-1 text-2xl font-bold text-[#38332F]">
              {reais(totalAberto)}
            </p>
          </Cartao>

          <Cartao className="border-[#B5A899] bg-[#E9E0D5] p-3">
            <p className="text-sm font-medium text-[#665D54]">Já recebido</p>
            <p className="mt-1 text-xl font-bold text-[#657B55]">
              {reais(totalPago)}
            </p>
          </Cartao>

          <Cartao className="border-[#B5A899] bg-[#E9E0D5] p-3">
            <p className="text-sm font-medium text-[#665D54]">Em aberto</p>
            <p className="mt-1 text-xl font-bold text-[#A34F43]">
              {reais(faltaReceber)}
            </p>
          </Cartao>
        </section>

        <div className="flex w-full min-w-0 shrink-0 items-center gap-2 overflow-x-auto pb-2">
          {FILTROS.map((f) => (
            <Chip
              key={f}
              ativo={filtro === f}
              aria-pressed={filtro === f}
              className="shrink-0 whitespace-nowrap"
              onClick={() => setFiltro(f)}
            >
              {f}
            </Chip>
          ))}
        </div>

        <Aviso>{erro}</Aviso>

        <section className="flex flex-col gap-3">
          {visiveis.length === 0 ? (
            <Cartao className="border-dashed border-[#B5A899] bg-[#E9E0D5] py-10 text-center">
              <p className="font-bold text-[#38332F]">
                Nenhuma comanda encontrada
              </p>

              <p className="mt-1 text-sm text-[#665D54]">
                {filtro === "Todas"
                  ? "Abra uma nova comanda para começar."
                  : "Não existem comandas abertas neste filtro."}
              </p>
            </Cartao>
          ) : (
            visiveis.map((c) => {
              const falta = valorFalta(c);
              const pago = valorPago(c);
              const desconto = Number(c.desconto_centavos ?? 0);

              const vazia = Number(c.itens ?? 0) === 0 && !c.possui_pagamentos;

              return (
                <div
                  key={c.id}
                  className="overflow-hidden rounded-2xl border border-[#B5A899] bg-[#E9E0D5] shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => aoAbrir(c.id)}
                    className="w-full p-4 text-left text-[#38332F] transition-colors hover:bg-[#DFD2C4] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C1845C]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-lg font-bold">
                          {c.identificador}
                        </p>

                        <p className="mt-0.5 text-sm text-[#665D54]">
                          {ROTULOS[c.tipo]} · {c.itens}{" "}
                          {c.itens === 1 ? "item" : "itens"} · {c.aberta_por}
                        </p>
                      </div>

                      <p className="shrink-0 text-lg font-bold text-[#38332F]">
                        {reais(valorDevido(c))}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#B5A899] pt-3 text-sm">
                      <span className="text-[#665D54]">
                        {pago > 0 ? `Pago ${reais(pago)}` : "Nada pago"}
                        {desconto > 0 && ` · desconto ${reais(desconto)}`}
                      </span>

                      <strong
                        className={
                          falta > 0
                            ? "shrink-0 text-[#A34F43]"
                            : "shrink-0 text-[#657B55]"
                        }
                      >
                        {falta > 0 ? `Falta ${reais(falta)}` : "Quitada"}
                      </strong>
                    </div>
                  </button>

                  {administrador && vazia && (
                    <div className="flex justify-end border-t border-[#B5A899] px-3 py-2">
                      <button
                        type="button"
                        disabled={excluindo !== null}
                        onClick={() => excluir(c)}
                        className="rounded-lg px-3 py-2 text-sm font-semibold text-[#A34F43] transition-colors hover:bg-[#F1DFDA] disabled:opacity-50"
                      >
                        {excluindo === c.id
                          ? "Excluindo..."
                          : "Excluir comanda"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      </main>

      <footer className="shrink-0 border-t border-[#B5A899] bg-[#C9BFB3] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-2">
          <Botao className="w-full" onClick={abrirNovo}>
            Nova comanda
          </Botao>

          {(aoVendaRapida || aoSair) && (
            <div className="flex gap-2">
              {aoVendaRapida && (
                <Botao
                  variante="secundario"
                  className="h-12 flex-1 text-base"
                  onClick={aoVendaRapida}
                >
                  Venda rápida
                </Botao>
              )}

              {aoSair && (
                <Botao
                  variante="secundario"
                  className="h-12 flex-1 text-base"
                  onClick={aoSair}
                >
                  Sair
                </Botao>
              )}
            </div>
          )}
        </div>
      </footer>

      {novo && (
        <Modal titulo="Nova comanda" posicao="centro" aoFechar={fecharNovo}>
          <p className="-mt-2 mb-4 text-sm text-[#665D54]">
            Escolha o tipo e informe a identificação.
          </p>

          <div className="mb-4 grid grid-cols-3 gap-2">
            {TIPOS.map(([k, nome]) => (
              <Chip
                key={k}
                ativo={tipo === k}
                aria-pressed={tipo === k}
                className="px-0"
                onClick={() => setTipo(k)}
              >
                {nome}
              </Chip>
            ))}
          </div>

          <Campo
            rotulo={rotuloCampo}
            value={identificador}
            autoFocus
            maxLength={60}
            placeholder={exemplo}
            onChange={(e) => setIdentificador(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && criar()}
          />

          <div className="mt-3">
            <Aviso>{erro}</Aviso>
          </div>

          <div className="mt-4 flex gap-2">
            <Botao
              variante="secundario"
              className="flex-1"
              onClick={fecharNovo}
            >
              Voltar
            </Botao>

            <Botao
              className="flex-1"
              disabled={!identificador.trim() || criando}
              onClick={criar}
            >
              {criando ? "Abrindo..." : "Abrir comanda"}
            </Botao>
          </div>
        </Modal>
      )}
    </div>
  );
}
