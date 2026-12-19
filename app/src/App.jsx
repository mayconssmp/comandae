import { useState } from "react";
import Login from "./telas/Login";
import Comandas from "./telas/Comandas";
import Comanda from "./telas/Comanda";
import FecharConta from "./telas/FecharConta";
import Caixa from "./telas/Caixa";
import { api, lerSessao, limparSessao } from "./api";

export default function App() {
  const [sessao, setSessao] = useState(lerSessao);
  const [tela, setTela] = useState({ nome: "comandas" });

  async function sair() {
    await api("/logout", { metodo: "POST" }).catch(() => {});
    limparSessao();
    setTela({ nome: "comandas" });
    setSessao(null);
  }

  if (!sessao) return <Login aoEntrar={setSessao} />;
  const lista = () => setTela({ nome: "comandas" });

  if (tela.nome === "comanda") {
    return (
      <Comanda
        id={tela.id}
        usuario={sessao.usuario}
        aoVoltar={lista}
        aoFechar={() => setTela({ nome: "fechar", id: tela.id })}
      />
    );
  }
  if (tela.nome === "fechar") {
    return (
      <FecharConta
        id={tela.id}
        aoVoltar={() => setTela({ nome: "comanda", id: tela.id })}
        aoConcluir={lista}
      />
    );
  }
  if (tela.nome === "caixa") return <Caixa aoVoltar={lista} />;
  return (
    <Comandas
      usuario={sessao.usuario}
      aoSair={sair}
      aoAbrir={(id) => setTela({ nome: "comanda", id })}
      aoCaixa={() => setTela({ nome: "caixa" })}
    />
  );
}
