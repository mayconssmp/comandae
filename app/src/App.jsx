import { useState } from 'react';
import Login from './telas/Login';
import Comandas from './telas/Comandas';
import Comanda from './telas/Comanda';
import { api, lerSessao, limparSessao } from './api';

export default function App() {
  const [sessao, setSessao] = useState(lerSessao);
  const [comandaId, setComandaId] = useState(null);

  async function sair() {
    await api('/logout', { metodo: 'POST' }).catch(() => {});
    limparSessao();
    setSessao(null);
  }

  if (!sessao) return <Login aoEntrar={setSessao} />;
  if (comandaId) {
    return <Comanda id={comandaId} usuario={sessao.usuario} aoVoltar={() => setComandaId(null)} />;
  }
  return <Comandas usuario={sessao.usuario} aoAbrir={setComandaId} aoSair={sair} />;
}