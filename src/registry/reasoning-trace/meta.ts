import type { ComponentMeta } from "@/lib/meta";

export const reasoningTraceMeta: ComponentMeta = {
  slug: "reasoning-trace",
  name: "Raciocínio",
  exportName: "ReasoningTrace",
  category: "IA",
  description:
    "Bloco de \"a IA está pensando\" para chats: cabeçalho com brilho que varre o texto e cronômetro, passos que entram um a um e, ao terminar, recolhe para \"Pensou por N s\".",
  preview: "center",
  replay: true,
  usage: { className: "text-neutral-900 dark:text-neutral-100" },
  notes: [
    "Use onDone para liberar a resposta do assistente quando o último passo concluir.",
    "Passe steps com os passos reais, na ordem em que chegam; doneTitle aceita {s} ou uma função (segundos) => texto.",
    "Com movimento reduzido, o brilho e o giro param e a lista abre e fecha sem animação de altura. Herda a cor do texto.",
  ],
  presets: [],
  groups: [
    {
      title: "Conteúdo",
      controls: [{ key: "title", label: "Título", kind: "text", default: "Pensando" }],
    },
    {
      title: "Comportamento",
      controls: [
        { key: "stepDuration", label: "Tempo por passo (ms)", kind: "range", min: 400, max: 3000, step: 100, default: 1200 },
        { key: "collapseOnDone", label: "Recolher ao terminar", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "steps", type: "string[]", default: "5 passos de exemplo", description: "Passos do raciocínio, na ordem em que aparecem." },
    { name: "stepDuration", type: "number", default: "1200", description: "Tempo de cada passo, em milissegundos." },
    { name: "title", type: "string", default: '"Pensando"', description: "Título enquanto pensa." },
    { name: "doneTitle", type: "string | (seconds: number) => string", default: '"Pensou por {s} s"', description: "Título ao terminar. {s} vira os segundos." },
    { name: "collapseOnDone", type: "boolean", default: "true", description: "Recolhe a lista de passos quando termina." },
    { name: "defaultOpen", type: "boolean", default: "true", description: "Se a lista começa aberta." },
    { name: "onDone", type: "(seconds: number) => void", default: "—", description: "Chamado uma vez quando o último passo conclui." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner." },
  ],
};
