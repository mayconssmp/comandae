export const reais = (centavos) =>
  (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// "R$ 1.240" quando não há centavos e "R$ 38,75" quando há.
export const reaisEnxuto = (centavos) =>
  centavos % 100 === 0
    ? (centavos / 100).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        maximumFractionDigits: 0,
      })
    : reais(centavos);

// Para cartões estreitos: sem centavos a partir de R$ 10.000 e "R$ 1,2 mi"
// a partir de R$ 1.000.000.
export function reaisCompacto(centavos) {
  if (centavos >= 100_000_000) {
    const milhoes = (centavos / 100_000_000).toLocaleString('pt-BR', {
      maximumFractionDigits: 1,
    });
    return `R$ ${milhoes} mi`;
  }
  if (centavos >= 1_000_000) {
    return (centavos / 100).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    });
  }
  return reaisEnxuto(centavos);
}

export const porcentagem = (n) =>
  `${n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

// Porcentagens inteiras que somam 100 (o que sobra vai para os maiores restos).
export function percentuais(valores) {
  const total = valores.reduce((a, b) => a + b, 0);
  if (total === 0) return valores.map(() => 0);
  const exatos = valores.map((v) => (v / total) * 100);
  const inteiros = exatos.map(Math.floor);
  let sobra = 100 - inteiros.reduce((a, b) => a + b, 0);
  exatos
    .map((e, i) => [e - inteiros[i], i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (sobra > 0) {
        inteiros[i] += 1;
        sobra -= 1;
      }
    });
  return inteiros;
}

export function paraCentavos(texto) {
  const t = String(texto).trim();
  if (!t) return null;
  const n = t.includes(',') ? Number(t.replace(/\./g, '').replace(',', '.')) : Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}
