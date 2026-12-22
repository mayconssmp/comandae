export default function Cabecalho({
  titulo,
  subtitulo,
  aoVoltar,
  direita,
  alinhar = "centro",
}) {
  const centro = alinhar === "centro";
  return (
    <header className="sticky top-0 z-30 border-b border-linha bg-fundo px-4 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="relative flex min-h-11 items-center">
        {aoVoltar && (
          <button
            onClick={aoVoltar}
            aria-label="Voltar"
            className="absolute left-0 flex h-11 w-11 items-center justify-center rounded-full border border-linha bg-cartao text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
          </button>
        )}
        <div
          className={`min-w-0 flex-1 ${
            centro ? "px-14 text-center" : aoVoltar ? "pl-14" : ""
          }`}
        >
          <h1 className="truncate text-xl font-bold leading-tight text-tinta">
            {titulo}
          </h1>
          {subtitulo && (
            <p className="truncate text-sm text-mudo">{subtitulo}</p>
          )}
        </div>
        {direita && <div className="absolute right-0">{direita}</div>}
      </div>
    </header>
  );
}
