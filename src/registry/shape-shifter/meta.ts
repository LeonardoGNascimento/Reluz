import type { ComponentMeta } from "@/lib/meta";

export const shapeShifterMeta: ComponentMeta = {
  slug: "shape-shifter",
  name: "Mascote mutante",
  exportName: "ShapeShifter",
  category: "IA",
  description:
    "Um mascote que muda de forma (esfera, urso, estrela e blob), cada uma com seus olhos e sua paleta: a cor vira e o contorno salta numa mola. Clique para trocar na hora.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "O contorno é um clip-path animado por mola; as cores trocam por fusão rápida. Os olhos piscam em intervalos aleatórios e flutuam de leve.",
    "Pausa fora da tela. Com movimento reduzido, as formas trocam sem animação, sem flutuar nem piscar.",
    "É um botão (aria-label \"Trocar de forma\"): funciona com Enter e Espaço.",
  ],
  presets: [],
  groups: [
    {
      title: "Aparência",
      controls: [{ key: "size", label: "Tamanho", kind: "range", min: 120, max: 420, step: 10, default: 320 }],
    },
    {
      title: "Movimento",
      controls: [
        { key: "interval", label: "Tempo em cada forma (ms)", kind: "range", min: 0, max: 5000, step: 100, default: 2000 },
      ],
    },
  ],
  props: [
    { name: "size", type: "number", default: "320", description: "Lado do mascote em pixels (limitado à largura do contêiner)." },
    { name: "interval", type: "number", default: "2000", description: "Tempo em cada forma, em ms. 0 desliga a troca automática (o clique ainda troca)." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilos do contêiner." },
  ],
};
