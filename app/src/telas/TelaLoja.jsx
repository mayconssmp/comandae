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
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho titulo="Comandaê" subtitulo="Informe o código da loja" />
      <main className="flex flex-1 flex-col gap-4 p-6 pb-24">
        <Aviso>{erro}</Aviso>
        <Campo
          rotulo="Código da loja"
          value={codigo}
          autoCapitalize="none"
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="Ex.: teste"
        />
        <Botao
          className="fixed bottom-0 left-0 w-full rounded-none"
          disabled={codigo.trim().length < 3}
          onClick={continuar}
        >
          Continuar
        </Botao>
      </main>
    </div>
  );
}
