const CHAVE = "comandae_loja";

export function lerLoja() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE));
  } catch {
    return null;
  }
}

export const salvarLoja = (loja) =>
  localStorage.setItem(CHAVE, JSON.stringify(loja));
export const limparLoja = () => localStorage.removeItem(CHAVE);
