export function Botao({ variante = "primario", className = "", ...props }) {
  const estilos = {
    primario: "bg-destaque text-sobre border-b-4 border-black/20",
    secundario: "bg-cartao text-tinta border-2 border-linha",
    perigo: "bg-cartao text-erro border-2 border-erro",
  };
  return (
    <button
      {...props}
      className={`h-14 rounded-2xl text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque disabled:opacity-50 ${estilos[variante]} ${className}`}
    />
  );
}

export function Cartao({ className = "", ...props }) {
  return (
    <div
      {...props}
      className={`rounded-2xl border border-linha bg-cartao p-4 text-tinta ${className}`}
    />
  );
}

export function Aviso({ tipo = "erro", children }) {
  if (!children) return null;
  const cor =
    tipo === "ok"
      ? "border-sucesso bg-sucesso-fundo text-sucesso"
      : "border-erro bg-erro-fundo text-erro";
  return (
    <p
      role={tipo === "ok" ? "status" : "alert"}
      className={`rounded-xl border-2 p-3 text-sm font-semibold ${cor}`}
    >
      {children}
    </p>
  );
}

export function Campo({
  rotulo,
  prefixo,
  classeRotulo = "",
  className = "",
  ...props
}) {
  const input = (
    <input
      {...props}
      className={`h-12 w-full min-w-0 rounded-xl border border-linha bg-cartao text-base font-semibold text-tinta placeholder:font-normal placeholder:text-mudo/70 focus:border-destaque focus:outline-none focus:ring-2 focus:ring-destaque/40 ${prefixo ? "pl-11 pr-3" : "px-3"} ${className}`}
    />
  );
  return (
    <label
      className={`flex flex-col gap-1 text-sm font-semibold text-mudo ${classeRotulo}`}
    >
      {rotulo}
      {prefixo ? (
        <span className="relative block">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base font-bold text-mudo">
            {prefixo}
          </span>
          {input}
        </span>
      ) : (
        input
      )}
    </label>
  );
}

export function Interruptor({ ligado, aoAlternar, rotulo }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      onClick={aoAlternar}
      className={`relative h-8 w-14 shrink-0 rounded-full border-2 transition-colors ${
        ligado ? "border-destaque bg-destaque" : "border-linha bg-cartao"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${
          ligado ? "left-7 bg-sobre" : "left-0.5 bg-tinta"
        }`}
      />
    </button>
  );
}

export function Chip({ ativo, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`h-11 shrink-0 rounded-full border px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque disabled:opacity-50 ${
        ativo
          ? "border-destaque bg-destaque text-sobre"
          : "border-linha bg-cartao text-tinta"
      } ${className}`}
    />
  );
}

export function Secao({ children }) {
  return (
    <h2 className="mt-2 text-xs font-bold uppercase tracking-widest text-mudo">
      {children}
    </h2>
  );
}
