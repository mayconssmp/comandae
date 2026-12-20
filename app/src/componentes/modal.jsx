import { useState } from "react";
import { Botao, Campo } from "./ui";

function Fundo({ children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-marrom/60 p-4">
      <div className="w-full max-w-md rounded-3xl bg-creme p-5 text-marrom">
        {children}
      </div>
    </div>
  );
}

export function PedirTexto({
  titulo,
  rotulo,
  minimo = 3,
  numerico = false,
  aoConfirmar,
  aoCancelar,
}) {
  const [valor, setValor] = useState("");
  const valido =
    valor.trim().length >= minimo && (!numerico || /^\d+$/.test(valor));
  return (
    <Fundo>
      <h2 className="mb-3 text-xl font-bold">{titulo}</h2>
      <Campo
        rotulo={rotulo}
        value={valor}
        autoFocus
        inputMode={numerico ? "numeric" : "text"}
        type={numerico ? "password" : "text"}
        maxLength={numerico ? 6 : 140}
        onChange={(e) => setValor(e.target.value)}
      />
      <div className="mt-4 flex gap-2">
        <Botao variante="secundario" className="flex-1" onClick={aoCancelar}>
          Voltar
        </Botao>
        <Botao
          className="flex-1"
          disabled={!valido}
          onClick={() => aoConfirmar(valor.trim())}
        >
          Confirmar
        </Botao>
      </div>
    </Fundo>
  );
}

export function Confirmar({
  titulo,
  texto,
  rotuloConfirmar = "Confirmar",
  perigo = false,
  aoConfirmar,
  aoCancelar,
}) {
  return (
    <Fundo>
      <h2 className="text-xl font-bold">{titulo}</h2>
      {texto && <p className="mt-2">{texto}</p>}
      <div className="mt-4 flex gap-2">
        <Botao variante="secundario" className="flex-1" onClick={aoCancelar}>
          Voltar
        </Botao>
        <Botao
          variante={perigo ? "perigo" : "primario"}
          className="flex-1"
          onClick={aoConfirmar}
        >
          {rotuloConfirmar}
        </Botao>
      </div>
    </Fundo>
  );
}
