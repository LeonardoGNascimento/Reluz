import type { ComponentMeta } from "@/lib/meta";

export const splitFlapMeta: ComponentMeta = {
  slug: "split-flap",
  name: "Letreiro",
  exportName: "SplitFlap",
  category: "Texto",
  description:
    "Painel de aeroporto com abas que viram. Cada letra gira por todos os caracteres do meio até chegar na certa, célula por célula.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "Mudar a prop text anima do texto atual para o novo; só as células que mudam giram.",
    "O texto fica no DOM para leitores de tela e as células são ocultas. Com movimento reduzido a troca é direta.",
    "A fonte encolhe sozinha para o painel caber na largura da tela.",
  ],
  presets: [
    { name: "Portão", values: { text: "PORTÃO 12  EMBARQUE", tone: "dark" } },
    { name: "Atraso", values: { text: "VOO 4821  ATRASADO", tone: "dark" } },
    { name: "Estação", values: { text: "PLATAFORMA 3  14:35", tone: "light" } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "text", label: "Texto", kind: "text", default: "PORTÃO 12  EMBARQUE" },
        { key: "length", label: "Células fixas", kind: "range", min: 0, max: 28, step: 1, default: 0 },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "speed", label: "Aba (ms)", kind: "range", min: 30, max: 200, step: 5, default: 70 },
        { key: "stagger", label: "Escalonamento (ms)", kind: "range", min: 0, max: 150, step: 5, default: 45 },
      ],
    },
    {
      title: "Aparência",
      controls: [
        { key: "size", label: "Tamanho", kind: "range", min: 20, max: 96, step: 2, default: 56 },
        {
          key: "tone",
          label: "Painel",
          kind: "select",
          options: [
            { value: "dark", label: "Escuro" },
            { value: "light", label: "Claro" },
          ],
          default: "dark",
        },
      ],
    },
  ],
  props: [
    { name: "text", type: "string", default: "—", description: "Texto exibido. Vira maiúsculas; acentos do português e - . : / ! ? são aceitos." },
    { name: "length", type: "number", default: "tamanho do texto", description: "Número fixo de células. Completa com espaços; se o texto for maior, o painel cresce." },
    { name: "speed", type: "number", default: "70", description: "Duração de cada aba, em ms." },
    { name: "stagger", type: "number", default: "45", description: "Atraso, em ms, entre o início de uma célula e o da próxima." },
    { name: "size", type: "number", default: "56", description: "Tamanho máximo da fonte em px. Encolhe em telas estreitas." },
    { name: "tone", type: '"dark" | "light"', default: '"dark"', description: "Cor do painel." },
    { name: "className", type: "string", default: "—", description: "Classe do contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
  ],
};
