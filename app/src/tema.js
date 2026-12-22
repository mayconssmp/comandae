const CHAVE = "comandae_tema";

export const lerTema = () => localStorage.getItem(CHAVE) || "auto";

export function aplicarTema(modo = lerTema()) {
  const escuro =
    modo === "escuro" ||
    (modo === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("escuro", escuro);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", escuro ? "#14110F" : "#FAF6EC");
}

export function salvarTema(modo) {
  localStorage.setItem(CHAVE, modo);
  aplicarTema(modo);
}

matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (lerTema() === "auto") aplicarTema();
});
