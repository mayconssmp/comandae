import { useState } from 'react';
import Login from './telas/Login';
import { api, lerSessao, limparSessao } from './api';

export default function App() {
  const [sessao, setSessao] = useState(lerSessao);

  async function sair() {
    await api('/logout', { metodo: 'POST' }).catch(() => {});
    limparSessao();
    setSessao(null);
  }

  if (!sessao) return <Login aoEntrar={setSessao} />;

  return (
    <div className="min-h-screen bg-creme text-marrom">
      <header className="rounded-b-3xl bg-marrom px-6 pb-6 pt-10 text-center text-creme">
        <h1 className="text-3xl font-bold">Olá, {sessao.usuario.nome}</h1>
        <p className="text-sm">{sessao.usuario.nivel_acesso}</p>
      </header>
      <main className="p-6">
        <button
          onClick={sair}
          className="h-12 w-full rounded-2xl border-2 border-marrom bg-bege font-bold"
        >
          Sair
        </button>
      </main>
    </div>
  );
}