import type { ComponentMeta } from "@/lib/meta";

export const islandMeta: ComponentMeta = {
  slug: "island",
  name: "Ilha",
  exportName: "Island",
  category: "IA",
  description:
    "Uma folha preta presa no topo: compacta enquanto algo trabalha, abre no lugar numa mola para mostrar o que precisa de você.",
  preview: "center",
  replay: false,
  usage: {
    children: "<IslandCard>Conteúdo da ilha aberta</IslandCard>",
  },
  notes: [
    "Controlada: guarde o estado em você e troque com onToggle. A altura aberta acompanha o conteúdo (ResizeObserver).",
    "O conteúdo fechado fica com inert e aria-hidden; a pílula expõe aria-expanded.",
    "Com movimento reduzido a troca é instantânea. Use IslandDot em lead para o ponto de estado com ping.",
  ],
  presets: [],
  groups: [
    {
      title: "Estado",
      controls: [
        { key: "open", label: "Aberta", kind: "toggle", default: true },
        {
          key: "tone",
          label: "Tom",
          kind: "select",
          default: "ask",
          options: [
            { value: "none", label: "Nenhum" },
            { value: "done", label: "Concluído" },
            { value: "ask", label: "Pede ação" },
          ],
        },
      ],
    },
    {
      title: "Medidas",
      controls: [
        {
          key: "width",
          label: "Largura aberta",
          kind: "range",
          min: 340,
          max: 560,
          step: 10,
          default: 440,
        },
        {
          key: "compactWidth",
          label: "Largura compacta",
          kind: "range",
          min: 180,
          max: 340,
          step: 10,
          default: 260,
        },
      ],
    },
  ],
  props: [
    {
      name: "open",
      type: "boolean",
      default: "false",
      description:
        "Aberta mostra children; fechada mostra só a pílula compacta.",
    },
    {
      name: "compact",
      type: "ReactNode",
      default: "—",
      description: "O que a pílula compacta diz. Use <b> para o nome.",
    },
    {
      name: "lead",
      type: "ReactNode",
      default: "—",
      description: "Algo à esquerda: rosto, ícone, ponto de estado.",
    },
    {
      name: "width",
      type: "number",
      default: "440",
      description: "Largura aberta em px.",
    },
    {
      name: "compactWidth",
      type: "number",
      default: "260",
      description: "Largura compacta em px.",
    },
    {
      name: "tone",
      type: '"none" | "done" | "ask"',
      default: '"none"',
      description: "Cor da bordinha acesa.",
    },
    {
      name: "onToggle",
      type: "() => void",
      default: "—",
      description: "Clique na pílula.",
    },
    {
      name: "className",
      type: "string",
      default: "—",
      description: "Classes do contêiner.",
    },
  ],
};
