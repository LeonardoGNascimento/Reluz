import type { ComponentMeta } from "@/lib/meta";

export const dotFieldMeta: ComponentMeta = {
  slug: "dot-field",
  name: "Grade de pontos",
  exportName: "DotField",
  category: "Fundos",
  description:
    "Grade de pontos em canvas que reage ao ponteiro: os pontos crescem, acendem e são empurrados com mola. O clique solta uma onda circular que atravessa a grade.",
  preview: "fill",
  usage: { className: "h-svh w-full", children: "<h1>Seu conteúdo aqui</h1>" },
  notes: [
    "Milhares de pontos a 60 fps: estado em typed arrays, desenho em lotes por cor e densidade de pixels limitada por maxDpr.",
    "Pausa fora da tela. Com movimento reduzido, a grade fica estática e sem cliques de onda.",
    "Mudar gap recalcula a grade; as demais props mudam sem reiniciar nada.",
  ],
  presets: [
    { name: "Âmbar", values: { background: "#0b0c0e", color: "#4a4f57", accent: "#f2c879" } },
    { name: "Gelo", values: { background: "#0a0e12", color: "#3d4a56", accent: "#8fd3e8" } },
    { name: "Verde-água", values: { background: "#08100f", color: "#34504c", accent: "#5ee0c0" } },
    { name: "Papel", values: { background: "#f3f2ef", color: "#b9b5ab", accent: "#c2410c" } },
    { name: "Tinta", values: { background: "#eef1f5", color: "#aab4c2", accent: "#1d4ed8" } },
  ],
  groups: [
    {
      title: "Cores",
      controls: [
        { key: "background", label: "Fundo", kind: "color", default: "#0b0c0e" },
        { key: "color", label: "Pontos", kind: "color", default: "#4a4f57" },
        { key: "accent", label: "Destaque", kind: "color", default: "#f2c879" },
      ],
    },
    {
      title: "Grade",
      controls: [
        { key: "gap", label: "Espaçamento", kind: "range", min: 10, max: 48, step: 1, default: 22 },
        { key: "size", label: "Tamanho", kind: "range", min: 0.5, max: 3, step: 0.1, default: 1.4 },
        { key: "speed", label: "Velocidade", kind: "range", min: 0, max: 2.5, step: 0.05, default: 1 },
      ],
    },
    {
      title: "Interação",
      controls: [
        { key: "interactive", label: "Seguir o ponteiro", kind: "toggle", default: true },
        { key: "ripple", label: "Onda no clique", kind: "toggle", default: true },
        { key: "radius", label: "Raio", kind: "range", min: 40, max: 400, step: 5, default: 150 },
        { key: "strength", label: "Força", kind: "range", min: 0, max: 2.5, step: 0.05, default: 1 },
      ],
    },
  ],
  props: [
    { name: "background", type: "string", default: '"#0b0c0e"', description: "Cor do fundo." },
    { name: "color", type: "string", default: '"#4a4f57"', description: "Cor dos pontos em repouso." },
    { name: "accent", type: "string", default: '"#f2c879"', description: "Cor dos pontos perto do ponteiro e nas ondas." },
    { name: "gap", type: "number", default: "22", description: "Distância entre os pontos, em px. Mudar recalcula a grade." },
    { name: "size", type: "number", default: "1.4", description: "Raio dos pontos em repouso, em px." },
    { name: "radius", type: "number", default: "150", description: "Raio de influência do ponteiro, em px." },
    { name: "strength", type: "number", default: "1", description: "Força do empurrão do ponteiro e das ondas." },
    { name: "ripple", type: "boolean", default: "true", description: "Clique solta uma onda circular." },
    { name: "interactive", type: "boolean", default: "true", description: "O ponteiro empurra e acende os pontos." },
    { name: "speed", type: "number", default: "1", description: "Velocidade da respiração e das ondas. 0 congela a respiração." },
    { name: "maxDpr", type: "number", default: "2", description: "Limite de densidade de pixels, para poupar CPU em telas retina." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner. Defina a altura aqui (ex.: h-svh w-full)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
    { name: "children", type: "ReactNode", default: "—", description: "Conteúdo desenhado por cima do fundo." },
  ],
};
