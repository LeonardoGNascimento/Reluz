import type { ComponentMeta } from "@/lib/meta";

export const inkDriftMeta: ComponentMeta = {
  slug: "ink-drift",
  name: "Ink Drift",
  exportName: "InkDrift",
  category: "Fundos",
  description:
    "Tinta que se dobra devagar sobre si mesma. Fundo em WebGL, sem dependências, que segue o ponteiro e para quando sai da tela.",
  preview: "fill",
  usage: { className: "h-svh w-full", children: "<h1>Seu conteúdo aqui</h1>" },
  notes: [
    "Pausa sozinho fora da tela e congela num quadro quando o sistema pede menos movimento.",
    "Os valores mudam sem recriar o contexto WebGL: dá para animar as props.",
  ],
  presets: [
    { name: "Tinta", values: { background: "#0c0d0f", colorA: "#1f4e5a", colorB: "#e9dcc4", colorC: "#e2572b" } },
    { name: "Brasa", values: { background: "#120806", colorA: "#6b1d0f", colorB: "#f2a541", colorC: "#fff1d6" } },
    { name: "Gelo", values: { background: "#eef2f5", colorA: "#9fb8c9", colorB: "#2b4a63", colorC: "#ffffff" } },
    { name: "Musgo", values: { background: "#0d110c", colorA: "#2f4a2a", colorB: "#c9d6a3", colorC: "#d9a441" } },
    { name: "Grafite", values: { background: "#0a0a0a", colorA: "#3a3a3a", colorB: "#d4d4d4", colorC: "#ffffff" } },
  ],
  groups: [
    {
      title: "Cores",
      controls: [
        { key: "background", label: "Fundo", kind: "color", default: "#0c0d0f" },
        { key: "colorA", label: "Tinta 1", kind: "color", default: "#1f4e5a" },
        { key: "colorB", label: "Tinta 2", kind: "color", default: "#e9dcc4" },
        { key: "colorC", label: "Tinta 3", kind: "color", default: "#e2572b" },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "speed", label: "Velocidade", kind: "range", min: 0, max: 2, step: 0.05, default: 0.35 },
        { key: "warp", label: "Dobra", kind: "range", min: 0, max: 2, step: 0.05, default: 1 },
        { key: "scale", label: "Escala", kind: "range", min: 0.5, max: 4, step: 0.1, default: 1.6 },
      ],
    },
    {
      title: "Acabamento",
      controls: [
        { key: "bands", label: "Contornos", kind: "range", min: 0, max: 1, step: 0.05, default: 0 },
        { key: "grain", label: "Grão", kind: "range", min: 0, max: 0.2, step: 0.01, default: 0.05 },
      ],
    },
    {
      title: "Ponteiro",
      controls: [
        { key: "interactive", label: "Seguir o ponteiro", kind: "toggle", default: true },
        { key: "pointerStrength", label: "Força", kind: "range", min: 0, max: 2, step: 0.05, default: 0.8 },
      ],
    },
  ],
  props: [
    { name: "background", type: "string", default: '"#0c0d0f"', description: "Cor do fundo, por trás da tinta." },
    { name: "colors", type: "[string, string, string]", default: '["#1f4e5a", "#e9dcc4", "#e2572b"]', description: "As três tintas, da mais presente para a mais rara." },
    { name: "speed", type: "number", default: "0.35", description: "Velocidade do movimento. 0 congela." },
    { name: "warp", type: "number", default: "1", description: "Quanto a tinta se dobra sobre si mesma." },
    { name: "scale", type: "number", default: "1.6", description: "Tamanho das manchas. Valor maior, mancha menor." },
    { name: "bands", type: "number", default: "0", description: "Intensidade das linhas de contorno. 0 desliga." },
    { name: "grain", type: "number", default: "0.05", description: "Ruído de filme por cima da imagem." },
    { name: "interactive", type: "boolean", default: "true", description: "O ponteiro empurra a tinta." },
    { name: "pointerStrength", type: "number", default: "0.8", description: "Força do empurrão do ponteiro." },
    { name: "maxDpr", type: "number", default: "1.5", description: "Limite de densidade de pixels, para poupar GPU em telas retina." },
    { name: "children", type: "ReactNode", default: "—", description: "Conteúdo desenhado por cima do fundo." },
  ],
};
