import type { ComponentMeta } from "@/lib/meta";

export const reasoningMeta: ComponentMeta = {
  slug: "reasoning",
  name: "Raciocínio do agente",
  exportName: "Reasoning",
  category: "Chat",
  description:
    "O pensamento do agente num cartão: abre sozinho enquanto ele pensa, com o texto chegando, o cursor piscando e o brilho varrendo o título, e recolhe em \"Pensou por 6s\" quando termina.",
  preview: "center",
  replay: true,
  usage: {
    className: "",
    children: "O teste de login quebra só no Safari. O cookie de sessão sai com SameSite=None mas sem Secure...",
  },
  notes: [
    "A prévia simula o texto chegando e a resposta embaixo; o componente é só o cartão. Passe isStreaming={true} enquanto o texto cresce e duration (segundos) quando terminar.",
    "Controlado com open e onOpenChange, ou solto com defaultOpen. Clicar no cabeçalho sempre abre e fecha, mesmo com autoClose.",
    "Com movimento reduzido o brilho do título para e o painel abre e fecha sem animar a altura. Segue o tema claro/escuro do site (classe dark).",
  ],
  presets: [],
  groups: [
    {
      title: "Comportamento",
      controls: [
        { key: "speed", label: "Velocidade", kind: "range", min: 0.5, max: 3, step: 0.25, default: 1 },
        { key: "autoClose", label: "Recolher ao terminar", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "isStreaming", type: "boolean", default: "false", description: "Abre sozinho e mostra \"Pensando…\" com brilho e cursor enquanto o texto chega." },
    { name: "duration", type: "number", default: "—", description: "Segundos pensando, para o título \"Pensou por 6s\"." },
    { name: "autoClose", type: "boolean", default: "true", description: "Recolhe sozinho depois que o texto termina de chegar." },
    { name: "autoCloseDelay", type: "number", default: "1000", description: "Espera antes de recolher, em milissegundos." },
    { name: "open", type: "boolean", default: "—", description: "Aberto ou fechado, controlado de fora." },
    { name: "defaultOpen", type: "boolean", default: "isStreaming", description: "Estado inicial quando não controlado." },
    { name: "onOpenChange", type: "(open: boolean) => void", default: "—", description: "Chamado quando abre ou fecha, por clique ou automaticamente." },
    { name: "streamingLabel", type: "string", default: '"Pensando…"', description: "Título enquanto pensa." },
    { name: "doneLabel", type: "(seconds?: number) => string", default: "Pensou por Ns", description: "Título ao terminar." },
    { name: "className", type: "string", default: "—", description: "Classes do cartão." },
  ],
};
