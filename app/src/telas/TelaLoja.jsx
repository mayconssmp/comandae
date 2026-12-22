import { useState } from "react";
import { api } from "../api";
import { salvarLoja } from "../loja";
import Cabecalho from "../componentes/Cabecalho";
import { Botao, Campo, Aviso } from "../componentes/ui";

export default function TelaLoja({ aoEscolher }) {
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function continuar() {
    if (codigo.trim().length < 3 || enviando) return;

    setErro("");
    setEnviando(true);

    try {
      const loja = await api(
        `/lojas/${encodeURIComponent(codigo.trim().toLowerCase())}`,
      );
      salvarLoja(loja);
      aoEscolher(loja);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho titulo="Comandaê" subtitulo="Acesso ao estabelecimento" />

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-5 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden border border-[#B5A899] bg-[#E9E0D5] shadow-sm md:grid-cols-[0.85fr_1.15fr]">
          <section className="flex flex-col justify-between bg-[#38332F] p-7 text-[#F0E7DC] sm:p-9">
            <div>
              <div className="mb-12 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center border border-[#A66C48] text-lg font-bold text-[#D4A47F]">
                  C
                </div>
                <span className="text-lg font-bold tracking-tight">
                  Comandaê
                </span>
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A47F]">
                Gestão de estabelecimentos
              </p>

              <h2 className="mt-4 max-w-xs text-3xl font-semibold leading-tight">
                Seu negócio começa por aqui.
              </h2>

              <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#C9BFB3]">
                Acesse o ambiente de trabalho do seu estabelecimento para
                acompanhar e gerenciar suas operações.
              </p>
            </div>

            <div className="mt-12 border-t border-[#51463E] pt-5">
              <p className="text-xs text-[#C9BFB3]">COMANDAÊ</p>
              <p className="mt-1 text-xs text-[#927F70]">
                Sistema de gestão comercial
              </p>
            </div>
          </section>

          <section className="flex flex-col justify-center p-6 sm:p-10">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#A66C48]">
                Identificação
              </p>

              <h2 className="mt-2 text-2xl font-bold text-[#38332F]">
                Acessar estabelecimento
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-[#665D54]">
                Informe o código da loja para continuar.
              </p>
            </div>

            <div className="flex flex-col gap-5">
              <Campo
                rotulo="Código da loja"
                value={codigo}
                autoCapitalize="none"
                onChange={(e) => {
                  setCodigo(e.target.value);
                  setErro("");
                }}
                placeholder="Ex.: minha-loja"
              />

              <Aviso>{erro}</Aviso>

              <Botao
                className="h-12! w-full text-sm"
                disabled={codigo.trim().length < 3 || enviando}
                onClick={continuar}
              >
                {enviando ? "Verificando..." : "Acessar loja"}
              </Botao>
            </div>

            <div className="mt-8 border-t border-[#B5A899] pt-5">
              <p className="text-xs leading-relaxed text-[#665D54]">
                Não sabe o código de acesso? Solicite essa informação ao
                administrador do estabelecimento.
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="px-4 pb-5 text-center">
        <p className="text-[11px] font-medium tracking-wider text-[#665D54]">
          COMANDAÊ · SISTEMA DE GESTÃO
        </p>
      </footer>
    </div>
  );
}
