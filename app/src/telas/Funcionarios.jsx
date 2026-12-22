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
    if (!novo.nome.trim()) return setErro("Informe o nome");
    if (!/^\d{4,6}$/.test(novo.pin))
      return setErro("O PIN deve ter de 4 a 6 números");
    if (novo.pin !== novo.pin2) return setErro("Os PINs não conferem");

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
      <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
        <Cabecalho
          titulo="Novo funcionário"
          subtitulo="Cadastro de acesso"
          aoVoltar={() => setNovo(null)}
        />

        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 p-4 sm:p-6">
          <div>
            <p className="text-sm font-medium text-[#A66C48]">Equipe</p>
            <h2 className="mt-1 text-xl font-bold">Dados do funcionário</h2>
            <p className="mt-1 text-sm text-[#665D54]">
              Cadastre o nome, o nível de acesso e um PIN para entrar no
              sistema.
            </p>
          </div>

          <Aviso>{erro}</Aviso>

          <section className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 sm:p-5">
            <div className="flex flex-col gap-4">
              <Campo
                rotulo="Nome do funcionário"
                value={novo.nome}
                onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
              />

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#38332F]">
                  Nível de acesso
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setNovo({ ...novo, nivel: "GARCOM" })}
                    className={`rounded-xl border p-4 text-left transition ${
                      novo.nivel === "GARCOM"
                        ? "border-[#A66C48] bg-[#A66C48] text-white shadow-sm"
                        : "border-[#B5A899] bg-[#F3EDE5] text-[#38332F] hover:bg-[#DFD2C4]"
                    }`}
                  >
                    <p className="font-bold">Garçom</p>
                    <p
                      className={`mt-1 text-xs ${
                        novo.nivel === "GARCOM"
                          ? "text-[#F3E5D9]"
                          : "text-[#665D54]"
                      }`}
                    >
                      Acesso operacional
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNovo({ ...novo, nivel: "ADMIN" })}
                    className={`rounded-xl border p-4 text-left transition ${
                      novo.nivel === "ADMIN"
                        ? "border-[#A66C48] bg-[#A66C48] text-white shadow-sm"
                        : "border-[#B5A899] bg-[#F3EDE5] text-[#38332F] hover:bg-[#DFD2C4]"
                    }`}
                  >
                    <p className="font-bold">Admin</p>
                    <p
                      className={`mt-1 text-xs ${
                        novo.nivel === "ADMIN"
                          ? "text-[#F3E5D9]"
                          : "text-[#665D54]"
                      }`}
                    >
                      Acesso administrativo
                    </p>
                  </button>
                </div>
              </div>

              <div className="border-t border-[#C9BFB3] pt-4">
                <h3 className="mb-1 font-bold text-[#38332F]">
                  Segurança de acesso
                </h3>
                <p className="mb-4 text-sm text-[#665D54]">
                  Defina um PIN numérico de 4 a 6 dígitos.
                </p>

                <div className="flex flex-col gap-4">
                  <Campo
                    rotulo="PIN"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={novo.pin}
                    onChange={(e) => setNovo({ ...novo, pin: e.target.value })}
                  />

                  <Campo
                    rotulo="Confirmar PIN"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={novo.pin2}
                    onChange={(e) => setNovo({ ...novo, pin2: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="mt-auto flex flex-col gap-2 sm:flex-row">
            <Botao className="w-full sm:flex-1" onClick={criar}>
              Cadastrar funcionário
            </Botao>
            <Botao
              variante="secundario"
              className="w-full sm:flex-1"
              onClick={() => setNovo(null)}
            >
              Cancelar
            </Botao>
          </div>
        </main>
      </div>
    );
  }

  const ativos = lista.filter((u) => u.ativo).length;
  const inativos = lista.length - ativos;

  return (
    <div className="flex min-h-screen flex-col bg-[#C9BFB3] text-[#38332F]">
      <Cabecalho
        titulo="Funcionários"
        subtitulo="Equipe e acessos"
        aoVoltar={aoVoltar}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 p-4 pb-6 sm:p-6">
        <div>
          <p className="text-sm font-medium text-[#A66C48]">
            Administração da equipe
          </p>
          <h2 className="mt-1 text-xl font-bold">Gerenciar funcionários</h2>
          <p className="mt-1 text-sm text-[#665D54]">
            Controle os acessos, altere PINs e gerencie os funcionários.
          </p>
        </div>

        <Aviso>{erro}</Aviso>
        <Aviso tipo="ok">{ok}</Aviso>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
            <p className="text-sm font-medium text-[#665D54]">
              Funcionários ativos
            </p>
            <p className="mt-2 text-2xl font-bold text-[#526344]">{ativos}</p>
          </div>

          <div className="rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4">
            <p className="text-sm font-medium text-[#665D54]">
              Funcionários inativos
            </p>
            <p className="mt-2 text-2xl font-bold text-[#963F35]">{inativos}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-[#38332F]">Lista da equipe</h3>
            <p className="text-sm text-[#665D54]">
              {lista.length}{" "}
              {lista.length === 1 ? "funcionário" : "funcionários"} cadastrados
            </p>
          </div>

          <button
            onClick={() => {
              setErro("");
              setOk("");
              setNovo({ nome: "", nivel: "GARCOM", pin: "", pin2: "" });
            }}
            className="shrink-0 rounded-xl bg-[#A66C48] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#895337]"
          >
            Novo funcionário
          </button>
        </div>

        {lista.length === 0 ? (
          <Cartao className="py-10 text-center">
            <h3 className="font-bold text-[#38332F]">
              Nenhum funcionário cadastrado
            </h3>
            <p className="mt-2 text-sm text-[#665D54]">
              Cadastre o primeiro funcionário para começar a gerenciar sua
              equipe.
            </p>
          </Cartao>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {lista.map((u) => (
              <Cartao
                key={u.id}
                className={`border border-[#B5A899] bg-[#E9E0D5] p-4 ${
                  u.ativo ? "" : "opacity-70"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-[#38332F]">
                      {u.nome}
                    </h3>

                    <p className="mt-1 text-sm text-[#665D54]">
                      {u.nivel_acesso === "ADMIN" ? "Administrador" : "Garçom"}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      u.ativo
                        ? "bg-[#E4E9DC] text-[#526344]"
                        : "bg-[#F1DFDA] text-[#963F35]"
                    }`}
                  >
                    {u.ativo ? "Ativo" : "Inativo"}
                  </span>
                </div>

                {String(u.id) === String(usuario.id) && (
                  <p className="mt-3 text-xs font-medium text-[#A66C48]">
                    Seu usuário
                  </p>
                )}

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#C9BFB3] pt-3">
                  <Chip className="h-10 text-sm" onClick={() => setPinDe(u)}>
                    Alterar PIN
                  </Chip>

                  {String(u.id) !== String(usuario.id) ? (
                    <Chip className="h-10 text-sm" onClick={() => alternar(u)}>
                      {u.ativo ? "Desativar" : "Reativar"}
                    </Chip>
                  ) : (
                    <div className="flex h-10 items-center justify-center rounded-xl bg-[#DFD2C4] text-xs font-medium text-[#665D54]">
                      Usuário atual
                    </div>
                  )}
                </div>
              </Cartao>
            ))}
          </div>
        )}
      </main>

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
