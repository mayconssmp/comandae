import { useState } from "react";
import { api } from "../api";
import { salvarLoja } from "../loja";
import Cabecalho from "../componentes/Cabecalho";
import { Botao, Campo, Aviso } from "../componentes/ui";

export default function TelaLoja({ aoEscolher }) {
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");

  async function continuar() {
    setErro("");
    try {
      const loja = await api(
        `/lojas/${encodeURIComponent(codigo.trim().toLowerCase())}`,
      );
      salvarLoja(loja);
      aoEscolher(loja);
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-creme text-marrom">
      <Cabecalho titulo="Comandaê" subtitulo="Informe o código da loja" />

      <main className="flex flex-1 items-center justify-center px-6 pb-20">
        <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-lg">
          <h2 className="mb-2 text-xl font-bold text-center">Bem-vindo!</h2>

          <p className="mb-6 text-center text-sm text-marrom/70">
            Digite o código da sua loja para continuar.
          </p>

          <Campo
            rotulo="Código da loja"
            value={codigo}
            autoCapitalize="none"
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ex.: teste"
          />

          <Aviso>{erro}</Aviso>
        </div>
      </main>

      <div className="shrink-0 p-4">
        <Botao
          className="w-full"
          disabled={codigo.trim().length < 3}
          onClick={continuar}
        >
          Continuar
        </Botao>
      </div>
    </div>
  );
}
