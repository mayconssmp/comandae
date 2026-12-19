export default function Cabecalho({ titulo, subtitulo, aoVoltar }) {
  return (
    <header className="sticky top-0 z-50 rounded-b-3xl bg-marrom px-6 pb-6 pt-10 text-center text-creme">
      {aoVoltar && (
        <button
          onClick={aoVoltar}
          aria-label="Voltar"
          className="absolute left-4 top-8 flex h-11 w-11 items-center justify-center rounded-2xl bg-creme"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#443627"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
      )}

      <h1 className="text-2xl font-bold">{titulo}</h1>
      {subtitulo && <p className="text-sm">{subtitulo}</p>}
    </header>
  );
}
