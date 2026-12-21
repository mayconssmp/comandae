import { useEffect, useState } from "react";
import { api } from "./api";

// [id na API, nome na aba, descrição embaixo das abas]
export const PERIODOS = [
  ["hoje", "Hoje", "Hoje, até agora"],
  ["semana", "Semana", "Últimos 7 dias, contando hoje"],
  ["mes", "Mês", "Últimos 30 dias, contando hoje"],
];

export const descricaoDoPeriodo = (periodo) =>
  PERIODOS.find(([id]) => id === periodo)[2];

// (O nome começa com "use" porque o lint do React exige isso para hooks.)
// Busca os números do painel e refaz a busca quando o período muda.
// "carregando" é calculado: enquanto o resultado guardado for de outro
// período, a tela mostra que está carregando.
export function usePainel(periodo) {
  const [res, setRes] = useState({ periodo: null });

  useEffect(() => {
    let atual = true;
    api(`/painel?periodo=${periodo}`)
      .then((dados) => atual && setRes({ periodo, dados }))
      .catch((e) => atual && setRes({ periodo, erro: e.message }));
    return () => {
      atual = false;
    };
  }, [periodo]);

  const pronto = res.periodo === periodo;
  return {
    dados: pronto ? res.dados : null,
    erro: pronto ? (res.erro ?? "") : "",
    carregando: !pronto,
  };
}
