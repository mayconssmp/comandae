import { useEffect, useRef, useState } from "react";
import Login from "./telas/Login";
import TelaLoja from "./telas/TelaLoja";
import Inicio from "./telas/Inicio";
import Comandas from "./telas/Comandas";
import Comanda from "./telas/Comanda";
import FecharConta from "./telas/FecharConta";
import Caixa from "./telas/Caixa";
import Produtos from "./telas/Produtos";
import Funcionarios from "./telas/Funcionarios";
import VendaRapida from "./telas/VendaRapida";
import Painel from "./telas/Painel";
import CurvaABC from "./telas/CurvaABC";
import Historico from "./telas/Historico";
import { api, lerSessao, limparSessao } from "./api";
import { lerLoja, limparLoja } from "./loja";
import { executarAcaoVoltar } from "./controleVoltar";

const SO_ADMIN = [
  "inicio",
  "caixa",
  "painel",
  "abc",
  "produtos",
  "funcionarios",
  "fechar",
  "historico",
];

export default function App() {
  const [loja, setLoja] = useState(lerLoja);
  const [sessao, setSessao] = useState(lerSessao);
  const [tela, setTela] = useState({ nome: "inicio" });
  const [periodoPainel, setPeriodoPainel] = useState("hoje");

  const telaAtual = useRef(tela);
  telaAtual.current = tela;

  const pilhaTelas = useRef([]);
  const voltarRef = useRef(null);

  function navegar(proxima) {
    pilhaTelas.current.push(telaAtual.current);
    telaAtual.current = proxima;
    setTela(proxima);
  }

  function irPara(proxima) {
    pilhaTelas.current = [];
    telaAtual.current = proxima;
    setTela(proxima);
  }

  function voltarTela() {
    if (executarAcaoVoltar()) return;

    const anterior = pilhaTelas.current.pop();

    if (anterior) {
      telaAtual.current = anterior;
      setTela(anterior);
      return;
    }

    const usuario = sessao?.usuario;
    if (!usuario) return;

    const admin = usuario.nivel_acesso === "ADMIN";
    const raiz = { nome: admin ? "inicio" : "comandas" };

    telaAtual.current = raiz;
    setTela(raiz);
  }

  voltarRef.current = voltarTela;

  useEffect(() => {
    window.history.pushState({ comandae: true }, "", window.location.href);

    function aoVoltarDoCelular() {
      window.history.pushState({ comandae: true }, "", window.location.href);
      voltarRef.current?.();
    }

    window.addEventListener("popstate", aoVoltarDoCelular);

    return () => {
      window.removeEventListener("popstate", aoVoltarDoCelular);
    };
  }, []);

  async function sair() {
    await api("/logout", { metodo: "POST" }).catch(() => {});
    limparSessao();
    limparLoja();
    pilhaTelas.current = [];
    telaAtual.current = { nome: "inicio" };
    setSessao(null);
    setLoja(null);
    setTela({ nome: "inicio" });
  }

  if (!loja) return <TelaLoja aoEscolher={setLoja} />;

  if (!sessao) {
    return (
      <Login
        loja={loja}
        aoEntrar={(novaSessao) => {
          pilhaTelas.current = [];
          setSessao(novaSessao);
          irPara({ nome: "inicio" });
        }}
        aoTrocarLoja={() => {
          limparLoja();
          setLoja(null);
        }}
      />
    );
  }

  const usuario = sessao.usuario;
  const admin = usuario.nivel_acesso === "ADMIN";
  const nome = !admin && SO_ADMIN.includes(tela.nome) ? "comandas" : tela.nome;

  const lista = () => irPara({ nome: "comandas" });

  if (nome === "venda") {
    return <VendaRapida aoVoltar={voltarTela} />;
  }

  if (nome === "comanda") {
    return (
      <Comanda
        id={tela.id}
        usuario={usuario}
        aoVoltar={voltarTela}
        aoFechar={() => navegar({ nome: "fechar", id: tela.id })}
      />
    );
  }

  if (nome === "fechar") {
    return (
      <FecharConta id={tela.id} aoVoltar={voltarTela} aoConcluir={lista} />
    );
  }

  if (nome === "caixa") return <Caixa aoVoltar={voltarTela} />;

  if (nome === "painel") {
    return (
      <Painel
        periodo={periodoPainel}
        aoMudarPeriodo={setPeriodoPainel}
        aoAbrirAbc={() => navegar({ nome: "abc" })}
        aoVoltar={voltarTela}
      />
    );
  }

  if (nome === "abc") {
    return <CurvaABC periodo={periodoPainel} aoVoltar={voltarTela} />;
  }

  if (nome === "produtos") return <Produtos aoVoltar={voltarTela} />;

  if (nome === "funcionarios") {
    return <Funcionarios usuario={usuario} aoVoltar={voltarTela} />;
  }

  if (nome === "historico") {
    return <Historico aoVoltar={voltarTela} />;
  }

  if (nome === "inicio") {
    return (
      <Inicio
        usuario={usuario}
        loja={loja}
        aoIr={(n) => navegar({ nome: n })}
        aoSair={sair}
      />
    );
  }

  return (
    <Comandas
      usuario={usuario}
      aoAbrir={(id) => navegar({ nome: "comanda", id })}
      aoVendaRapida={() => navegar({ nome: "venda" })}
      aoVoltar={admin ? voltarTela : undefined}
      aoSair={admin ? undefined : sair}
    />
  );
}
