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
const ROTULOS = { MESA: "Mesa", NOME: "Por nome", DELIVERY: "Delivery" };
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
    <div className="flex h-dvh flex-col overflow-hidden bg-fundo text-tinta">
      <Cabecalho
        titulo="Comandas"
        subtitulo={`${usuario.nome} · ${usuario.nivel_acesso}`}
        aoVoltar={aoVoltar}
      />

      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-3">
          <Cartao className="p-3">
            <p className="text-sm text-mudo">Comandas abertas</p>
            <p className="mt-1 text-2xl font-bold">{lista.length}</p>
          </Cartao>

          <Cartao className="p-3">
            <p className="text-sm text-mudo">Total a pagar</p>
            <p className="mt-1 text-2xl font-bold">{reais(totalAberto)}</p>
          </Cartao>

          <Cartao className="p-3">
            <p className="text-sm text-mudo">Já recebido</p>
            <p className="mt-1 text-xl font-bold text-sucesso">
              {reais(totalPago)}
            </p>
          </Cartao>

          <Cartao className="p-3">
            <p className="text-sm text-mudo">Em aberto</p>
            <p className="mt-1 text-xl font-bold text-erro">
              {reais(faltaReceber)}
            </p>
          </Cartao>
        </div>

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

        {!novo && <Aviso>{erro}</Aviso>}

        <section className="flex flex-col gap-3">
          {visiveis.length === 0 ? (
            <Cartao className="border-dashed py-10 text-center">
              <p className="font-bold">Nenhuma comanda encontrada</p>
              <p className="mt-1 text-sm text-mudo">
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

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => aoAbrir(c.id)}
                  className="w-full rounded-2xl border border-linha bg-cartao p-4 text-left text-tinta transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold">
                        {c.identificador}
                      </p>
                      <p className="mt-0.5 text-sm text-mudo">
                        {ROTULOS[c.tipo]} · {c.itens}{" "}
                        {c.itens === 1 ? "item" : "itens"} · {c.aberta_por}
                      </p>
                    </div>

                    <p className="shrink-0 text-lg font-bold">
                      {reais(valorDevido(c))}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-linha pt-3 text-sm">
                    <span className="text-mudo">
                      {pago > 0 ? `Pago ${reais(pago)}` : "Nada pago"}
                      {desconto > 0 && ` · desconto ${reais(desconto)}`}
                    </span>

                    <strong
                      className={falta > 0 ? "text-erro" : "text-sucesso"}
                    >
                      {falta > 0 ? `Falta ${reais(falta)}` : "Quitada"}
                    </strong>
                  </div>
                </button>
              );
            })
          )}
        </section>
      </main>

      <footer className="shrink-0 border-t border-linha bg-fundo p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
          <p className="-mt-2 mb-4 text-sm text-mudo">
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
