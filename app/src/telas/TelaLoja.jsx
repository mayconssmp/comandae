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
      <Cabecalho titulo="Comandaê" subtitulo="Acesso à loja" />

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md rounded-2xl bg-[#38332F] p-3 shadow-[0_25px_60px_-8px_rgba(35,29,24,0.65),0_12px_25px_rgba(35,29,24,0.35)]">
          {" "}
          <section className="rounded-xl bg-[#E9E0D5] px-6 py-9 sm:px-9 sm:py-11">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-[#38332F]">
                Acessar loja
              </h2>

              <p className="mt-2 text-sm text-[#665D54]">
                Digite o código da sua loja para entrar.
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
                {enviando ? "Verificando..." : "Entrar"}
              </Botao>
            </div>

            <div className="mt-8 border-t border-[#B5A899] pt-5">
              <p className="text-xs leading-relaxed text-[#665D54]">
                Não sabe o código? Consulte o administrador da loja.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
