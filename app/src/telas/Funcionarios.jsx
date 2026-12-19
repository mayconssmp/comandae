import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import Cabecalho from "../componentes/Cabecalho";
import { Botao, Cartao, Aviso, Campo, Chip } from "../componentes/ui";
import { PedirTexto } from "../componentes/modal";

export default function Funcionarios({ usuario, aoVoltar }) {
  const [lista, setLista] = useState([]);
  const [novo, setNovo] = useState(null);
  const [pinDe, setPinDe] = useState(null);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");

  const ler = useCallback(
    () =>
      api("/admin/usuarios")
        .then(setLista)
        .catch((e) => setErro(e.message)),
    [],
  );
  useEffect(() => {
    ler();
  }, [ler]);

  async function chamar(fn, mensagem = "") {
    setErro("");
    setOk("");
    try {
      await fn();
      setOk(mensagem);
      ler();
      return true;
    } catch (e) {
      setErro(e.message);
      return false;
    }
  }

  const alternar = (u) =>
    chamar(() =>
      api(`/admin/usuarios/${u.id}`, {
        metodo: "PATCH",
        corpo: { ativo: !u.ativo },
      }),
    );

  function definirPin(pin) {
    const u = pinDe;
    setPinDe(null);
    return chamar(
      () =>
        api(`/admin/usuarios/${u.id}/pin`, { metodo: "PUT", corpo: { pin } }),
      `PIN de ${u.nome} alterado.`,
    );
  }

  async function criar() {
    if (!novo.nome.trim()) return setErro("informe o nome");
    if (!/^\d{4,6}$/.test(novo.pin))
      return setErro("o PIN deve ter de 4 a 6 números");
    if (novo.pin !== novo.pin2) return setErro("os PINs não conferem");
    const feito = await chamar(
      () =>
        api("/admin/usuarios", {
          metodo: "POST",
          corpo: {
            nome: novo.nome.trim(),
            nivel_acesso: novo.nivel,
            pin: novo.pin,
          },
        }),
      `${novo.nome.trim()} cadastrado.`,
    );
    if (feito) setNovo(null);
  }

  if (novo) {
    return (
      <div className="flex min-h-screen flex-col bg-creme text-marrom">
        <Cabecalho titulo="Novo funcionário" aoVoltar={() => setNovo(null)} />
        <main className="flex flex-1 flex-col gap-3 p-6">
          <Aviso>{erro}</Aviso>
          <Campo
            rotulo="Nome"
            value={novo.nome}
            onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
          />
          <div className="flex gap-2">
            <Chip
              ativo={novo.nivel === "GARCOM"}
              className="flex-1"
              onClick={() => setNovo({ ...novo, nivel: "GARCOM" })}
            >
              Garçom
            </Chip>
            <Chip
              ativo={novo.nivel === "ADMIN"}
              className="flex-1"
              onClick={() => setNovo({ ...novo, nivel: "ADMIN" })}
            >
              Admin
            </Chip>
          </div>
          <Campo
            rotulo="PIN (4 a 6 números)"
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={novo.pin}
            onChange={(e) => setNovo({ ...novo, pin: e.target.value })}
          />
          <Campo
            rotulo="Repita o PIN"
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={novo.pin2}
            onChange={(e) => setNovo({ ...novo, pin2: e.target.value })}
          />
          <Botao className="mt-auto" onClick={criar}>
            Cadastrar
          </Botao>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-creme text-marrom">
      <Cabecalho
        titulo="Funcionários"
        subtitulo="Acessos e PINs"
        aoVoltar={aoVoltar}
      />
      <main className="flex flex-1 flex-col gap-3 p-6">
        <Aviso>{erro}</Aviso>
        <Aviso tipo="ok">{ok}</Aviso>
        {lista.map((u) => (
          <Cartao key={u.id} className={u.ativo ? "" : "opacity-60"}>
            <p className="flex justify-between font-bold">
              <span>
                {u.nome}{" "}
                <span className="font-normal">
                  · {u.nivel_acesso === "ADMIN" ? "Admin" : "Garçom"}
                </span>
              </span>
              <span>{u.ativo ? "Ativo" : "Inativo"}</span>
            </p>
            <div className="mt-2 flex gap-2">
              <Chip className="h-10 flex-1 text-sm" onClick={() => setPinDe(u)}>
                Novo PIN
              </Chip>
              {String(u.id) !== String(usuario.id) && (
                <Chip
                  className="h-10 flex-1 text-sm"
                  onClick={() => alternar(u)}
                >
                  {u.ativo ? "Desativar" : "Reativar"}
                </Chip>
              )}
            </div>
          </Cartao>
        ))}
      </main>
      <footer className="border-t-2 border-bege p-4">
        <Botao
          className="w-full"
          onClick={() => {
            setErro("");
            setOk("");
            setNovo({ nome: "", nivel: "GARCOM", pin: "", pin2: "" });
          }}
        >
          Novo funcionário
        </Botao>
      </footer>
      {pinDe && (
        <PedirTexto
          titulo={`Novo PIN de ${pinDe.nome}`}
          rotulo="PIN (4 a 6 números)"
          minimo={4}
          numerico
          aoConfirmar={definirPin}
          aoCancelar={() => setPinDe(null)}
        />
      )}
    </div>
  );
}
