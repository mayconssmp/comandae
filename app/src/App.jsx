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

  const estadoAtual = useRef({ loja, sessao, tela });
  estadoAtual.current = { loja, sessao, tela };

  useEffect(() => {
    window.history.pushState({ comandae: true }, "", window.location.href);

    function aoVoltarDoCelular() {
      const { loja, sessao, tela } = estadoAtual.current;

      // Cria novamente a proteção para impedir que o app seja fechado.
      window.history.pushState({ comandae: true }, "", window.location.href);

      if (!loja || !sessao) return;

      const admin = sessao.usuario.nivel_acesso === "ADMIN";
      const nome =
        !admin && SO_ADMIN.includes(tela.nome) ? "comandas" : tela.nome;

      if (nome === "comanda") {
        setTela({ nome: "comandas" });
        return;
      }

      if (nome === "fechar") {
        setTela({ nome: "comanda", id: tela.id });
        return;
      }

      if (nome === "venda") {
        setTela({ nome: "comandas" });
        return;
      }

      if (nome === "abc") {
        setTela({ nome: "painel" });
        return;
      }

      if (nome !== "inicio" && nome !== "comandas") {
        setTela({ nome: admin ? "inicio" : "comandas" });
      }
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
    setSessao(null);
    setLoja(null);
    setTela({ nome: "inicio" });
  }

  if (!loja) return <TelaLoja aoEscolher={setLoja} />;

  if (!sessao) {
    return (
      <Login
        loja={loja}
        aoEntrar={setSessao}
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

  const casa = () => setTela({ nome: admin ? "inicio" : "comandas" });
  const lista = () => setTela({ nome: "comandas" });

  if (nome === "venda") {
    return <VendaRapida aoVoltar={casa} />;
  }

  if (nome === "comanda") {
    return (
      <Comanda
        id={tela.id}
        usuario={usuario}
        aoVoltar={lista}
        aoFechar={() => setTela({ nome: "fechar", id: tela.id })}
      />
    );
  }

  if (nome === "fechar") {
    return (
      <FecharConta
        id={tela.id}
        aoVoltar={() => setTela({ nome: "comanda", id: tela.id })}
        aoConcluir={lista}
      />
    );
  }

  if (nome === "caixa") return <Caixa aoVoltar={casa} />;

  if (nome === "painel") {
    return (
      <Painel
        periodo={periodoPainel}
        aoMudarPeriodo={setPeriodoPainel}
        aoAbrirAbc={() => setTela({ nome: "abc" })}
        aoVoltar={casa}
      />
    );
  }

  if (nome === "abc") {
    return (
      <CurvaABC
        periodo={periodoPainel}
        aoVoltar={() => setTela({ nome: "painel" })}
      />
    );
  }

  if (nome === "produtos") return <Produtos aoVoltar={casa} />;

  if (nome === "funcionarios") {
    return <Funcionarios usuario={usuario} aoVoltar={casa} />;
  }

  if (nome === "historico") {
    return <Historico aoVoltar={casa} />;
  }

  if (nome === "inicio") {
    return (
      <Inicio
        usuario={usuario}
        loja={loja}
        aoIr={(n) => setTela({ nome: n })}
        aoSair={sair}
      />
    );
  }

  return (
    <Comandas
      usuario={usuario}
      aoAbrir={(id) => setTela({ nome: "comanda", id })}
      aoVendaRapida={() => setTela({ nome: "venda" })}
      aoVoltar={admin ? casa : undefined}
      aoSair={admin ? undefined : sair}
    />
  );
}
