export const reais = (centavos) =>
  (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export const reaisCompacto = (centavos) =>
  (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 1,
  });

export const reaisEnxuto = (centavos) =>
  (centavos / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

export const percentuais = (valores) => {
  const total = valores.reduce((soma, valor) => soma + Number(valor || 0), 0);

  if (total === 0) return valores.map(() => 0);

  return valores.map(
    (valor) => Math.round((Number(valor || 0) / total) * 1000) / 10,
  );
};

export const porcentagem = (valor) =>
  `${Number(valor || 0).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  })}%`;

export function paraCentavos(texto) {
  const t = String(texto).trim();
  if (!t) return null;

  const n = t.includes(",")
    ? Number(t.replace(/\./g, "").replace(",", "."))
    : Number(t);

  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}
