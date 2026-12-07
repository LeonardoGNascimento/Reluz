import { codeToHtml } from "shiki";

/** Destaque do arquivo do componente: vesper (escuro, tons de pêssego e âmbar) e vitesse (papel). */
export async function highlightSource(code: string) {
  "use cache";
  return codeToHtml(code, {
    lang: "tsx",
    themes: { light: "vitesse-light", dark: "vesper" },
    defaultColor: "light",
  });
}
