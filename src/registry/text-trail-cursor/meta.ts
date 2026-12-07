import type { ComponentMeta } from "@/lib/meta";

export const textTrailCursorMeta: ComponentMeta = {
  slug: "text-trail-cursor",
  name: "Rastro de Texto",
  exportName: "TextTrailCursor",
  category: "Cursor",
  description:
    "Uma cadeia de caracteres presa ao cursor por molas: o primeiro elo vem rápido, os seguintes ficam para trás e a frase se curva atrás do movimento. Ao parar, ela se estica ao lado do ponteiro.",
  preview: "fill",
  usage: { className: "h-80 w-full" },
  notes: [
    "O efeito vive dentro do container (overflow oculto) e não esconde o cursor da página. Use scope=\"window\" para escutar a janela inteira; nesse caso a camada fica fixa na tela e não pode estar dentro de um ancestral com transform.",
    "A camada é decorativa (aria-hidden, sem eventos de ponteiro). Com color=\"currentColor\" (padrão) a cor acompanha o texto do container e funciona nos temas claro e escuro.",
    "Respeita prefers-reduced-motion: os caracteres ficam alinhados ao lado do cursor, sem mola. O laço de animação para sozinho quando a cadeia assenta.",
  ],
  presets: [
    { name: "Padrão", values: { text: "RASTRO ELÁSTICO", springStrength: 0.15, spacing: 12, fontSize: 12, offsetX: 15, offsetY: 15 } },
    { name: "Solto", values: { springStrength: 0.07, spacing: 12, fontSize: 12 } },
    { name: "Firme", values: { springStrength: 0.35, spacing: 12, fontSize: 12 } },
    { name: "Estrelas", values: { text: "✦ ✦ ✦ ✦ ✦ ✦", springStrength: 0.15, spacing: 14, fontSize: 15 } },
  ],
  groups: [
    {
      title: "Texto",
      controls: [
        { key: "text", label: "Caracteres", kind: "text", default: "RASTRO ELÁSTICO" },
        { key: "uppercase", label: "Caixa alta", kind: "toggle", default: true },
        { key: "fontSize", label: "Tamanho", kind: "range", min: 9, max: 28, step: 1, default: 12 },
        { key: "spacing", label: "Espaçamento", kind: "range", min: 6, max: 32, step: 1, default: 12 },
      ],
    },
    {
      title: "Física",
      controls: [{ key: "springStrength", label: "Rigidez da mola", kind: "range", min: 0.03, max: 0.5, step: 0.01, default: 0.15 }],
    },
    {
      title: "Posição",
      controls: [
        { key: "offsetX", label: "Deslocamento X", kind: "range", min: -40, max: 60, step: 1, default: 15 },
        { key: "offsetY", label: "Deslocamento Y", kind: "range", min: -40, max: 60, step: 1, default: 15 },
        {
          key: "scope",
          label: "Escopo",
          kind: "select",
          default: "container",
          options: [
            { value: "container", label: "Só no palco" },
            { value: "window", label: "Página inteira" },
          ],
        },
      ],
    },
  ],
  props: [
    { name: "text", type: "string", default: '"RASTRO ELÁSTICO"', description: "Caracteres da cadeia que segue o cursor, um por elo (espaços contam como elo)." },
    { name: "springStrength", type: "number", default: "0.15", description: "Rigidez da mola do primeiro caractere. Os seguintes ficam progressivamente mais moles, então valores baixos deixam a cadeia mais longa e solta." },
    { name: "offsetX", type: "number", default: "15", description: "Deslocamento horizontal da cadeia em relação ao cursor, em px." },
    { name: "offsetY", type: "number", default: "15", description: "Deslocamento vertical da cadeia em relação ao cursor, em px." },
    { name: "spacing", type: "number", default: "12", description: "Distância horizontal entre caracteres quando a cadeia está parada, em px." },
    { name: "fontSize", type: "number", default: "12", description: "Tamanho da fonte, em px." },
    { name: "color", type: "string", default: '"currentColor"', description: "Cor dos caracteres. Qualquer cor CSS; currentColor herda a cor do texto do container." },
    { name: "uppercase", type: "boolean", default: "true", description: "Escreve os caracteres em caixa alta." },
    { name: "scope", type: '"container" | "window"', default: '"container"', description: "Onde o ponteiro é escutado: só no container ou na janela inteira (camada fixa)." },
    { name: "className", type: "string", default: "undefined", description: "Classes do container (defina a altura aqui)." },
    { name: "style", type: "CSSProperties", default: "undefined", description: "Estilo do container." },
    { name: "children", type: "ReactNode", default: "undefined", description: "Conteúdo do container; a cadeia aparece por cima dele sem capturar cliques." },
  ],
};
