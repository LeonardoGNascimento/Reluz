import type { ComponentMeta } from "@/lib/meta";

export const dotGlobeMeta: ComponentMeta = {
  slug: "dot-globe",
  name: "Globo de pontos",
  exportName: "DotGlobe",
  category: "Mídia",
  description:
    "Globo de pontos em canvas: gira devagar, arrasta com inércia e as conexões sobem em arco de uma cidade a outra.",
  preview: "center",
  replay: true,
  usage: { className: "" },
  notes: [
    "Pausa fora da tela e, com prefers-reduced-motion, fica parado mostrando os arcos inteiros. Com foco, as setas esquerda e direita giram o globo.",
    "Os pontos usam a cor do texto do contêiner; o desenho da terra vem de uma grade de 2,6° embutida no próprio arquivo.",
  ],
  presets: [
    { name: "Violeta", values: { arcColor: "#a78bfa" } },
    { name: "Brasa", values: { arcColor: "#e2572b" } },
    { name: "Mar", values: { arcColor: "#1f8a9e" } },
  ],
  groups: [
    {
      title: "Movimento",
      controls: [
        { key: "speed", label: "Rotação (rpm)", kind: "range", min: 0, max: 6, step: 0.1, default: 1.6 },
        { key: "tilt", label: "Inclinação", kind: "range", min: 0, max: 45, step: 1, default: 18 },
        { key: "draggable", label: "Arrastar", kind: "toggle", default: true },
      ],
    },
    {
      title: "Cor",
      controls: [{ key: "arcColor", label: "Arcos", kind: "color", default: "#a78bfa" }],
    },
  ],
  props: [
    { name: "size", type: "number", default: "420", description: "Lado em px. O canvas encolhe junto com o contêiner." },
    { name: "arcs", type: "{ from: [number, number]; to: [number, number] }[]", default: "8 rotas", description: "Conexões entre cidades, em [lat, lng]." },
    { name: "speed", type: "number", default: "1.6", description: "Rotações por minuto. 0 para." },
    { name: "tilt", type: "number", default: "18", description: "Inclinação do eixo, em graus." },
    { name: "color", type: "string", default: "currentColor", description: "Cor dos pontos. Padrão: a cor do texto." },
    { name: "arcColor", type: "string", default: '"#a78bfa"', description: "Cor dos arcos." },
    { name: "draggable", type: "boolean", default: "true", description: "Arraste para girar, com inércia." },
  ],
};
