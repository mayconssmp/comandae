const CHAVE = 'comandae_sessao';

export function lerSessao() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE));
  } catch {
    return null;
  }
}

export function salvarSessao(sessao) {
  localStorage.setItem(CHAVE, JSON.stringify(sessao));
}

export function limparSessao() {
  localStorage.removeItem(CHAVE);
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const sessao = lerSessao();
  const resposta = await fetch(`/api${caminho}`, {
    method: metodo,
    headers: {
      ...(corpo ? { 'Content-Type': 'application/json' } : {}),
      ...(sessao ? { Authorization: `Bearer ${sessao.token}` } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    if (resposta.status === 401 && sessao) {
      limparSessao();
      window.location.reload();
    }
    throw Object.assign(new Error(dados.erro ?? 'erro inesperado'), {
      status: resposta.status,
    });
  }
  return dados;
}