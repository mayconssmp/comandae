import { useEffect, useState } from "react";
import { Botao, Campo } from "./ui";

export function Modal({ titulo, posicao = "centro", aoFechar, children }) {
  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && aoFechar?.();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  return (
    <div
      role="presentation"
      onClick={aoFechar}
      className={`fixed inset-0 z-50 flex justify-center bg-black/50 p-4 ${
        posicao === "baixo" ? "items-end" : "items-center"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-linha bg-fundo p-5 text-tinta shadow-xl"
      >
        {titulo && <h2 className="mb-3 text-xl font-bold">{titulo}</h2>}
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
  posicao = "baixo",
  aoConfirmar,
  aoCancelar,
}) {
  const [valor, setValor] = useState("");
  const valido =
    valor.trim().length >= minimo && (!numerico || /^\d+$/.test(valor));
  return (
    <Modal titulo={titulo} posicao={posicao} aoFechar={aoCancelar}>
      <Campo
        rotulo={rotulo}
        value={valor}
        autoFocus
        inputMode={numerico ? "numeric" : "text"}
        type={numerico ? "password" : "text"}
        maxLength={numerico ? 6 : 140}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) =>
          e.key === "Enter" && valido && aoConfirmar(valor.trim())
        }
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
    </Modal>
  );
}

export function Confirmar({
  titulo,
  texto,
  rotuloConfirmar = "Confirmar",
  perigo = false,
  posicao = "baixo",
  aoConfirmar,
  aoCancelar,
}) {
  return (
    <Modal titulo={titulo} posicao={posicao} aoFechar={aoCancelar}>
      {texto && <p className="mb-1">{texto}</p>}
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
    </Modal>
  );
}
