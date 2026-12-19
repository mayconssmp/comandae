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

export function Campo({ rotulo, className = "", ...props }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-bold">
      {rotulo}
      <input
        {...props}
        className={`h-12 rounded-xl border-2 border-marrom bg-white px-3 text-base font-semibold ${className}`}
      />
    </label>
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
