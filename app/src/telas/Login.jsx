import { useEffect, useState } from "react";
import { api, salvarSessao } from "../api";

const TECLAS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "apagar",
  "0",
  "entrar",
];

export default function Login({ loja, aoEntrar, aoTrocarLoja }) {
  const [usuarios, setUsuarios] = useState([]);
  const [escolhido, setEscolhido] = useState(null);
  const [pin, setPin] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api(`/estabelecimentos/${loja.id}/usuarios`)
      .then(setUsuarios)
      .catch(() => setErro("Sem conexão com a API"));
  }, [loja.id]);

  async function entrar() {
    if (!escolhido || pin.length < 4 || enviando) return;
    setEnviando(true);
    setErro("");

    try {
      const sessao = await api("/login", {
        metodo: "POST",
        corpo: {
          estabelecimento_id: loja.id,
          usuario_id: escolhido.id,
          pin,
        },
      });
      salvarSessao(sessao);
      aoEntrar(sessao);
    } catch (e) {
      setErro(e.message);
      setPin("");
    } finally {
      setEnviando(false);
    }
  }

  function tocar(tecla) {
    setErro("");
    if (tecla === "apagar") setPin((p) => p.slice(0, -1));
    else if (tecla === "entrar") entrar();
    else setPin((p) => (p.length < 6 ? p + tecla : p));
  }

  function trocar() {
    setEscolhido(null);
    setPin("");
    setErro("");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <header className="relative overflow-hidden rounded-b-[2rem] bg-[#38332F] px-6 pb-10 pt-12 text-center text-[#F0E7DC] shadow-lg">
        <div className="absolute inset-x-0 top-0 h-1 bg-[#A66C48]" />

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#A66C48]/50 bg-[#51463E]">
          <span className="text-2xl font-bold tracking-tight text-[#D4A47F]">
            C
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight">Comandaê</h1>

        <p className="mt-2 text-sm text-[#D4C2B0]">
          {escolhido ? escolhido.nome : loja.nome}
        </p>

        <div className="mx-auto mt-5 h-px w-16 bg-[#A66C48]" />
        <p className="mt-3 text-xs tracking-widest text-[#C9BFB3]">
          GESTÃO DO ESTABELECIMENTO
        </p>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 py-7 sm:px-6">
        {erro && (
          <p className="rounded-xl border border-[#A34F43] bg-[#F1DFDA] p-3 text-sm font-semibold text-[#963F35]">
            {erro}
          </p>
        )}

        {!escolhido ? (
          <>
            <div className="text-center">
              <p className="text-sm font-medium text-[#A66C48]">Bem-vindo</p>
              <h2 className="mt-1 text-xl font-bold text-[#38332F]">
                Quem está acessando?
              </h2>
              <p className="mt-1 text-sm text-[#665D54]">
                Selecione seu usuário para continuar.
              </p>
            </div>

            {usuarios.length === 0 ? (
              <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-5 text-center">
                <p className="font-semibold text-[#38332F]">
                  Nenhum usuário disponível
                </p>
                <p className="mt-1 text-sm text-[#665D54]">
                  Verifique sua conexão ou tente novamente.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {usuarios.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => setEscolhido(u)}
                    className="group flex min-h-16 items-center gap-3 rounded-2xl border border-[#B5A899] bg-[#E9E0D5] px-4 py-3 text-left transition hover:border-[#A66C48] hover:bg-[#DFD2C4] active:scale-[0.99]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#38332F] text-lg font-bold text-[#D4A47F]">
                      {u.nome.charAt(0).toUpperCase()}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-[#38332F]">
                        {u.nome}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#665D54]">
                        Acessar minha conta
                      </span>
                    </span>

                    <span className="text-xl text-[#A66C48] transition group-hover:translate-x-1">
                      →
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={aoTrocarLoja}
              className="mt-auto rounded-xl py-3 text-sm font-semibold text-[#665D54] underline decoration-[#B5A899] underline-offset-4 transition hover:text-[#895337]"
            >
              Trocar estabelecimento
            </button>
          </>
        ) : (
          <>
            <div className="text-center">
              <p className="text-sm font-medium text-[#A66C48]">
                Acesso seguro
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#38332F]">
                Digite seu PIN
              </h2>
              <p className="mt-1 text-sm text-[#665D54]">
                Informe seu código de acesso para entrar.
              </p>
            </div>

            <div className="flex min-h-20 items-center justify-center rounded-2xl border border-[#B5A899] bg-[#E9E0D5]">
              <div className="flex justify-center gap-4">
                {Array.from({ length: 6 }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3.5 w-3.5 rounded-full border-2 transition ${
                      i < pin.length
                        ? "border-[#A66C48] bg-[#A66C48]"
                        : "border-[#B5A899] bg-[#F3EDE5]"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {TECLAS.map((t) => (
                <button
                  key={t}
                  onClick={() => tocar(t)}
                  disabled={enviando}
                  className={`h-16 rounded-2xl font-bold shadow-sm transition active:scale-95 disabled:opacity-50 ${
                    t === "entrar"
                      ? "border border-[#895337] bg-[#A66C48] text-white hover:bg-[#895337]"
                      : t === "apagar"
                        ? "border border-[#B5A899] bg-[#DFD2C4] text-[#51463E] hover:bg-[#D2C2B1]"
                        : "border border-[#51463E] bg-[#38332F] text-[#F0E7DC] hover:bg-[#51463E]"
                  } ${t === "apagar" || t === "entrar" ? "text-sm" : "text-2xl"}`}
                >
                  {t === "apagar"
                    ? "Apagar"
                    : t === "entrar"
                      ? enviando
                        ? "Entrando..."
                        : "Entrar"
                      : t}
                </button>
              ))}
            </div>

            <button
              onClick={trocar}
              disabled={enviando}
              className="mt-auto rounded-xl py-3 text-sm font-semibold text-[#665D54] underline decoration-[#B5A899] underline-offset-4 transition hover:text-[#895337] disabled:opacity-50"
            >
              Trocar usuário
            </button>
          </>
        )}
      </main>

      <footer className="py-4 text-center">
        <p className="text-xs font-medium tracking-wide text-[#665D54]">
          COMANDAÊ · SISTEMA DE GESTÃO
        </p>
      </footer>
    </div>
  );
}
