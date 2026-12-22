export default function Cabecalho({
  titulo,
  subtitulo,
  aoVoltar,
  direita,
  alinhar = "centro",
}) {
  const centro = alinhar === "centro";

  return (
    <header className="sticky top-0 z-30 border-b border-[#51463E] bg-[#38332F] px-4 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] shadow-sm">
      <div className="relative flex min-h-11 items-center">
        {aoVoltar && (
          <button
            type="button"
            onClick={aoVoltar}
            aria-label="Voltar"
            className="absolute left-0 flex h-11 w-11 items-center justify-center rounded-xl border border-[#B77B55] bg-[#A66C48] text-white transition-colors hover:bg-[#895337] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A47F]"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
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
          <h1 className="truncate text-xl font-bold leading-tight text-[#F0E7DC]">
            {titulo}
          </h1>

          {subtitulo && (
            <p className="truncate text-sm text-[#C9BFB3]">{subtitulo}</p>
          )}
        </div>

        {direita && <div className="absolute right-0">{direita}</div>}
      </div>
    </header>
  );
}
