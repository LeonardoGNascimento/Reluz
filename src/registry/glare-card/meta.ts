import type { ComponentMeta } from "@/lib/meta";

export const glareCardMeta: ComponentMeta = {
  slug: "glare-card",
  name: "Reflexo",
  exportName: "GlareCard",
  category: "Cards",
  description:
    "Card que inclina em 3D seguindo o ponteiro, com um reflexo de luz que acompanha o dedo ou o mouse. Camadas internas flutuam em profundidades diferentes.",
  preview: "center",
  usage: {
    className: "aspect-[5/7] w-64",
    children:
      '<GlareCard.Layer depth={30} className="absolute inset-0 grid place-items-center">\n    Seu conteúdo\n  </GlareCard.Layer>',
  },
  notes: [
    "Use GlareCard.Layer depth={n} nos filhos para dar profundidade: o valor é em px e também desloca a camada em paralaxe.",
    "O card precisa de tamanho (className) e o conteúdo vai posicionado de forma absoluta dentro dele.",
    "No toque o reflexo segue o arrasto horizontal; com movimento reduzido o card fica parado e só o reflexo aparece.",
  ],
  presets: [
    { name: "Suave", values: { maxTilt: 10, glare: 0.4, glareColor: "#ffffff", scale: 1.02, perspective: 1100, radius: 20 } },
    { name: "Vidro", values: { maxTilt: 18, glare: 0.8, glareColor: "#ffffff", scale: 1.05, perspective: 800, radius: 28 } },
    { name: "Âmbar", values: { maxTilt: 14, glare: 0.7, glareColor: "#ffd9a0", scale: 1.03, perspective: 900, radius: 16 } },
    { name: "Dramático", values: { maxTilt: 26, glare: 0.6, glareColor: "#ffffff", scale: 1.08, perspective: 500, radius: 12 } },
  ],
  groups: [
    {
      title: "Inclinação",
      controls: [
        { key: "maxTilt", label: "Inclinação máx. (°)", kind: "range", min: 0, max: 35, step: 1, default: 14 },
        { key: "perspective", label: "Perspectiva (px)", kind: "range", min: 300, max: 1800, step: 50, default: 900 },
        { key: "scale", label: "Escala no hover", kind: "range", min: 1, max: 1.15, step: 0.01, default: 1.03 },
      ],
    },
    {
      title: "Reflexo",
      controls: [
        { key: "glare", label: "Intensidade", kind: "range", min: 0, max: 1, step: 0.05, default: 0.55 },
        { key: "glareColor", label: "Cor da luz", kind: "color", default: "#ffffff" },
      ],
    },
    {
      title: "Forma",
      controls: [{ key: "radius", label: "Raio (px)", kind: "range", min: 0, max: 40, step: 1, default: 20 }],
    },
  ],
  props: [
    { name: "maxTilt", type: "number", default: "14", description: "Inclinação máxima em graus, em cada eixo." },
    { name: "glare", type: "number", default: "0.55", description: "Intensidade do reflexo de 0 a 1. 0 desliga." },
    { name: "glareColor", type: "string", default: '"#ffffff"', description: "Cor da luz do reflexo." },
    { name: "scale", type: "number", default: "1.03", description: "Escala aplicada com o ponteiro sobre o card." },
    { name: "perspective", type: "number", default: "900", description: "Distância da perspectiva em px. Menor deixa o 3D mais forte." },
    { name: "radius", type: "number", default: "20", description: "Raio dos cantos, usado também para recortar o reflexo." },
    { name: "className", type: "string", default: "—", description: "Classes do wrapper. Defina o tamanho aqui." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilos do wrapper." },
    { name: "children", type: "ReactNode", default: "—", description: "Conteúdo do card. Use GlareCard.Layer para camadas com profundidade." },
    { name: "GlareCard.Layer depth", type: "number", default: "20", description: "Profundidade da camada em px (translateZ) e intensidade da paralaxe." },
  ],
};
