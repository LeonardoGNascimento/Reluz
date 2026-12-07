import type { ComponentMeta } from "@/lib/meta";

export const lightBeamsMeta: ComponentMeta = {
  slug: "light-beams",
  name: "Feixes",
  exportName: "LightBeams",
  category: "Fundos",
  description:
    "Feixes de luz que descem do topo como refletores atravessando névoa. Fundo em WebGL com poeira suspensa; os feixes se cruzam devagar e inclinam em direção ao ponteiro.",
  preview: "fill",
  usage: { className: "h-svh w-full", children: "<h1>Seu conteúdo aqui</h1>" },
  notes: [
    "Pausa sozinho fora da tela e congela num quadro quando o sistema pede menos movimento.",
    "Os valores mudam sem recriar o contexto WebGL: dá para animar as props. Em fundo claro, use uma luz mais clara que o fundo.",
  ],
  presets: [
    { name: "Quente", values: { background: "#09090a", color: "#ffe9c4", haze: 0.6 } },
    { name: "Frio", values: { background: "#05080c", color: "#cfe6ff", haze: 0.6 } },
    { name: "Âmbar", values: { background: "#0c0704", color: "#ffb347", haze: 0.7 } },
    { name: "Verde-água", values: { background: "#030a09", color: "#9ff2dd", haze: 0.65 } },
    { name: "Dia", values: { background: "#b7c4cf", color: "#ffffff", haze: 0.6, intensity: 1.3 } },
  ],
  groups: [
    {
      title: "Cores",
      controls: [
        { key: "background", label: "Fundo", kind: "color", default: "#09090a" },
        { key: "color", label: "Luz", kind: "color", default: "#ffe9c4" },
      ],
    },
    {
      title: "Feixes",
      controls: [
        { key: "count", label: "Quantidade", kind: "range", min: 1, max: 14, step: 1, default: 7 },
        { key: "angle", label: "Inclinação", kind: "range", min: -45, max: 45, step: 1, default: 12 },
        { key: "spread", label: "Abertura", kind: "range", min: 0, max: 80, step: 1, default: 26 },
        { key: "intensity", label: "Intensidade", kind: "range", min: 0.2, max: 2.5, step: 0.05, default: 1.2 },
      ],
    },
    {
      title: "Ar",
      controls: [
        { key: "haze", label: "Névoa e poeira", kind: "range", min: 0, max: 1, step: 0.05, default: 0.6 },
        { key: "speed", label: "Velocidade", kind: "range", min: 0, max: 3, step: 0.05, default: 0.6 },
      ],
    },
    {
      title: "Ponteiro",
      controls: [{ key: "interactive", label: "Inclinar com o ponteiro", kind: "toggle", default: true }],
    },
  ],
  props: [
    { name: "background", type: "string", default: '"#09090a"', description: "Cor do fundo." },
    { name: "color", type: "string", default: '"#ffe9c4"', description: "Cor da luz." },
    { name: "count", type: "number", default: "7", description: "Quantidade de feixes, de 1 a 14." },
    { name: "angle", type: "number", default: "12", description: "Inclinação média dos feixes, em graus." },
    { name: "spread", type: "number", default: "26", description: "Abertura do leque: quanto cada feixe se afasta da inclinação média, em graus." },
    { name: "speed", type: "number", default: "0.6", description: "Velocidade do movimento. 0 congela." },
    { name: "intensity", type: "number", default: "1.2", description: "Brilho dos feixes." },
    { name: "haze", type: "number", default: "0.6", description: "Névoa e poeira no ar, de 0 a 1." },
    { name: "interactive", type: "boolean", default: "true", description: "Os feixes inclinam levemente em direção ao ponteiro." },
    { name: "maxDpr", type: "number", default: "1.25", description: "Limite de densidade de pixels, para poupar GPU em telas retina." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner. Defina a altura aqui (ex.: h-svh w-full)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
    { name: "children", type: "ReactNode", default: "—", description: "Conteúdo desenhado por cima do fundo." },
  ],
};
