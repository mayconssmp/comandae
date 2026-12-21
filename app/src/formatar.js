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

export const percentuais = (valor) =>
  `${Number(valor || 0).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  })}%`;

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
