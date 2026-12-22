import { useEffect, useRef, useState } from "react";
import { Botao, Campo } from "./ui";
import { registrarAcaoVoltar } from "../controleVoltar";

export function Modal({ titulo, posicao = "centro", aoFechar, children }) {
  const fecharRef = useRef(aoFechar);
  fecharRef.current = aoFechar;

  useEffect(() => {
    const remover = registrarAcaoVoltar(() => {
      fecharRef.current?.();
    });

    const tecla = (e) => {
      if (e.key === "Escape") {
        fecharRef.current?.();
      }
    };

    window.addEventListener("keydown", tecla);

    return () => {
      remover();
      window.removeEventListener("keydown", tecla);
    };
  }, []);

  return (
    <div
      role="presentation"
      className={`fixed inset-0 z-50 flex justify-center bg-black/50 p-4 ${
        posicao === "baixo" ? "items-end" : "items-center"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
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
