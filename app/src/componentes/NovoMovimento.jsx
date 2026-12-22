import { useEffect, useRef, useState } from "react";
import { Botao, Campo, Aviso } from "./ui";
import { paraCentavos } from "../formatar";
import { registrarAcaoVoltar } from "../controleVoltar";

export default function NovoMovimento({ tipo, aoConfirmar, aoCancelar }) {
  const [valor, setValor] = useState("");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");

  const cancelarRef = useRef(aoCancelar);
  cancelarRef.current = aoCancelar;

  useEffect(() => {
    return registrarAcaoVoltar(() => cancelarRef.current?.());
  }, []);

  const centavos = paraCentavos(valor);
  const valido = centavos > 0 && motivo.trim().length >= 3;

  async function confirmar() {
    setErro("");
    try {
      await aoConfirmar({ valor_centavos: centavos, motivo: motivo.trim() });
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-marrom/60 p-4">
      <div className="flex w-full max-w-md flex-col gap-3 rounded-3xl bg-creme p-5 text-marrom">
        <h2 className="text-xl font-bold">
          {tipo === "SANGRIA" ? "Sangria (retirada)" : "Suprimento (entrada)"}
        </h2>

        <Aviso>{erro}</Aviso>

        <Campo
          rotulo="Valor em reais"
          inputMode="decimal"
          value={valor}
          autoFocus
          onChange={(e) => setValor(e.target.value)}
        />

        <Campo
          rotulo="Motivo"
          value={motivo}
          maxLength={140}
          placeholder="Ex.: pagamento de fornecedor"
          onChange={(e) => setMotivo(e.target.value)}
        />

        <div className="flex gap-2">
          <Botao variante="secundario" className="flex-1" onClick={aoCancelar}>
            Voltar
          </Botao>
          <Botao className="flex-1" disabled={!valido} onClick={confirmar}>
            Confirmar
          </Botao>
        </div>
      </div>
    </div>
  );
}
