import type { ComponentMeta } from "@/lib/meta";

export const orbitRingsMeta: ComponentMeta = {
  slug: "orbit-rings",
  name: "Anéis em órbita",
  exportName: "OrbitRings",
  category: "IA",
  description:
    "Mascotes ou fotos girando em anéis tracejados em volta de um centro, cada anel num sentido e numa velocidade. Os itens ficam sempre em pé e o giro para com o cursor em cima.",
  preview: "center",
  usage: {
    children: undefined,
  },
  notes: [
    "Só CSS: sem JavaScript por quadro. Com movimento reduzido os anéis ficam parados.",
    "Sem items, a lista padrão de mascotes é usada; se houver menos itens que lugares, a lista se repete. Fotos entram por src e são recortadas em círculo.",
    "A órbita ocupa a largura de size (padrão 420 px) e encolhe junto com o contêiner.",
  ],
  presets: [
    { name: "Padrão", values: { duration: 38, innerCount: 6, outerCount: 10, pauseOnHover: true } },
    { name: "Lento", values: { duration: 90, innerCount: 5, outerCount: 8, pauseOnHover: true } },
    { name: "Denso", values: { duration: 30, innerCount: 8, outerCount: 14, pauseOnHover: true } },
  ],
  groups: [
    {
      title: "Movimento",
      controls: [
        { key: "duration", label: "Volta (s)", kind: "range", min: 10, max: 120, step: 1, default: 38 },
        { key: "pauseOnHover", label: "Parar no hover", kind: "toggle", default: true },
      ],
    },
    {
      title: "Anéis",
      controls: [
        { key: "innerCount", label: "Itens no anel de dentro", kind: "range", min: 2, max: 10, step: 1, default: 6 },
        { key: "outerCount", label: "Itens no anel de fora", kind: "range", min: 2, max: 18, step: 1, default: 10 },
      ],
    },
  ],
  props: [
    { name: "items", type: "{ src?, shape?, color?, label? }[]", default: "mascotes padrão", description: "Fotos (src) ou mascotes desenhados (shape + color). Se faltar, repete." },
    { name: "rings", type: "number[]", default: "[6, 10]", description: "Quantos itens em cada anel, de dentro para fora." },
    { name: "duration", type: "number", default: "38", description: "Segundos da volta do anel de dentro. Cada anel seguinte é 55% mais lento e gira ao contrário." },
    { name: "center", type: "ReactNode", default: "marca reluz", description: "O que fica no meio." },
    { name: "pauseOnHover", type: "boolean", default: "true", description: "Para o giro com o cursor em cima." },
    { name: "size", type: "number", default: "420", description: "Largura da órbita em px; encolhe com o contêiner e nunca passa de metade da largura da tela." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no contêiner." },
  ],
};
