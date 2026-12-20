export function Botao({ variante = "primario", className = "", ...props }) {
  const estilos = {
    primario: "bg-laranja border-b-4 border-laranja-escuro",
    secundario: "bg-bege border-2 border-marrom",
    perigo: "bg-bege border-2 border-perigo text-perigo",
  };
  return (
    <button
      {...props}
      className={`h-14 rounded-2xl text-lg font-bold text-marrom disabled:opacity-50 ${estilos[variante]} ${className}`}
    />
  );
}

export function Cartao({ className = "", ...props }) {
  return (
    <div
      {...props}
      className={`rounded-2xl border border-borda bg-bege p-4 ${className}`}
    />
  );
}

export function Aviso({ tipo = "erro", children }) {
  if (!children) return null;
  const cor =
    tipo === "ok"
      ? "border-ok bg-ok-fundo text-ok"
      : "border-perigo bg-perigo-fundo text-perigo";
  return (
    <p className={`rounded-xl border-2 p-3 text-sm font-semibold ${cor}`}>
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
      className={`h-12 w-full min-w-0 rounded-xl border-2 border-marrom bg-white text-base font-semibold placeholder:font-normal placeholder:text-suave/60 ${prefixo ? "pl-11 pr-3" : "px-3"} ${className}`}
    />
  );
  return (
    <label className={`flex flex-col gap-1 text-sm font-bold ${classeRotulo}`}>
      {rotulo}
      {prefixo ? (
        <span className="relative block">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base font-bold text-suave">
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
      className={`relative h-8 w-14 shrink-0 rounded-full border-2 border-marrom transition-colors ${ligado ? "bg-laranja" : "bg-bege"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-marrom transition-all ${ligado ? "left-7" : "left-0.5"}`}
      />
    </button>
  );
}

export function Chip({ ativo, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`h-11 shrink-0 rounded-xl border-2 border-marrom px-4 font-bold ${ativo ? "bg-laranja" : "bg-bege"} ${className}`}
    />
  );
}

export function Secao({ children }) {
  return (
    <h2 className="mt-2 text-xs font-bold uppercase tracking-widest text-suave">
      {children}
    </h2>
  );
}
