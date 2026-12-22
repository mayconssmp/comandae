const acoesVoltar = [];

export function registrarAcaoVoltar(acao) {
  const registro = { acao };

  acoesVoltar.push(registro);

  return () => {
    const indice = acoesVoltar.indexOf(registro);

    if (indice !== -1) {
      acoesVoltar.splice(indice, 1);
    }
  };
}

export function executarAcaoVoltar() {
  const registro = acoesVoltar[acoesVoltar.length - 1];

  if (!registro) return false;

  registro.acao();
  return true;
}
