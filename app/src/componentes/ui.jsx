export function Botao({ variante = "primario", className = "", ...props }) {
  const estilos = {
    primario:
      "border border-[#A66C48] bg-[#A66C48] text-white shadow-sm hover:bg-[#895337] hover:border-[#895337]",
    secundario:
      "border border-[#B5A899] bg-[#E9E0D5] text-[#38332F] hover:bg-[#DFD2C4] hover:border-[#A66C48]",
    perigo:
      "border border-[#B85C50] bg-[#F3E1DC] text-[#963F35] hover:bg-[#EBD0CA]",
  };

  return (
    <button
      {...props}
      className={`h-14 rounded-xl text-base font-bold transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1845C] disabled:cursor-not-allowed disabled:opacity-50 ${estilos[variante]} ${className}`}
    />
  );
}

export function Cartao({ className = "", ...props }) {
  return (
    <div
      {...props}
      className={`rounded-2xl border border-[#B5A899] bg-[#E9E0D5] p-4 text-[#38332F] shadow-sm ${className}`}
    />
  );
}

export function Aviso({ tipo = "erro", children }) {
  if (!children) return null;

  const cor =
    tipo === "ok"
      ? "border-[#8B9B78] bg-[#E4E9DC] text-[#526344]"
      : "border-[#C9877C] bg-[#F1DFDA] text-[#963F35]";

  return (
    <p
      role={tipo === "ok" ? "status" : "alert"}
      className={`rounded-xl border p-3 text-sm font-semibold ${cor}`}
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
      className={`h-12 w-full min-w-0 rounded-xl border border-[#B5A899] bg-[#F3EDE5] text-base font-semibold text-[#38332F] placeholder:font-normal placeholder:text-[#918477] focus:border-[#A66C48] focus:outline-none focus:ring-2 focus:ring-[#C1845C]/30 ${
        prefixo ? "pl-11 pr-3" : "px-3"
      } ${className}`}
    />
  );

  return (
    <label
      className={`flex flex-col gap-1 text-sm font-semibold text-[#665D54] ${classeRotulo}`}
    >
      {rotulo}

      {prefixo ? (
        <span className="relative block">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base font-bold text-[#665D54]">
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
      className={`relative h-8 w-14 shrink-0 rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1845C] ${
        ligado
          ? "border-[#A66C48] bg-[#A66C48]"
          : "border-[#B5A899] bg-[#D8CEC2]"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full shadow-sm transition-all ${
          ligado ? "left-7 bg-white" : "left-0.5 bg-[#665D54]"
        }`}
      />
    </button>
  );
}

export function Chip({ ativo, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`h-11 shrink-0 rounded-full border px-4 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1845C] disabled:cursor-not-allowed disabled:opacity-50 ${
        ativo
          ? "border-[#A66C48] bg-[#A66C48] text-white"
          : "border-[#B5A899] bg-[#E9E0D5] text-[#38332F] hover:border-[#A66C48] hover:bg-[#DFD2C4]"
      } ${className}`}
    />
  );
}

export function Secao({ children }) {
  return (
    <h2 className="mt-2 text-xs font-bold uppercase tracking-widest text-[#786B5E]">
      {children}
    </h2>
  );
}
