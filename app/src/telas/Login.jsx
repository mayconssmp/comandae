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
      .catch(() => setErro("sem conexão com a API"));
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
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <header className="rounded-b-3xl bg-marrom px-6 pb-6 pt-10 text-center text-creme">
        <h1 className="text-3xl font-bold">Comandaê</h1>
        <p className="text-sm">{escolhido ? escolhido.nome : loja.nome}</p>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-6">
        {erro && (
          <p className="rounded-xl border-2 border-red-800 bg-red-100 p-3 text-sm font-semibold text-red-900">
            {erro}
          </p>
        )}

        {!escolhido ? (
          <div className="flex flex-col gap-3">
            {usuarios.map((u) => (
              <button
                key={u.id}
                onClick={() => setEscolhido(u)}
                className="h-14 rounded-2xl border border-bege bg-bege text-lg font-bold"
              >
                {u.nome}
              </button>
            ))}

            <button
              onClick={aoTrocarLoja}
              className="mt-2 text-sm font-bold underline"
            >
              Trocar loja
            </button>
          </div>
        ) : (
          <>
            <p className="text-center text-lg font-bold">Digite seu PIN</p>

            <div className="flex justify-center gap-3">
              {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
                <span
                  key={i}
                  className={`h-4 w-4 rounded-full border-2 border-marrom ${
                    i < pin.length ? "bg-marrom" : ""
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3">
              {TECLAS.map((t) => (
                <button
                  key={t}
                  onClick={() => tocar(t)}
                  disabled={enviando}
                  className={`h-16 rounded-2xl text-2xl font-bold ${
                    t === "entrar"
                      ? "bg-laranja text-marrom"
                      : "bg-marrom text-creme"
                  } ${t === "apagar" || t === "entrar" ? "text-base" : ""}`}
                >
                  {t === "apagar" ? "Apagar" : t === "entrar" ? "Entrar" : t}
                </button>
              ))}
            </div>

            <button
              onClick={trocar}
              className="mt-2 text-sm font-bold underline"
            >
              Trocar usuário
            </button>
          </>
        )}
      </main>
    </div>
  );
}
