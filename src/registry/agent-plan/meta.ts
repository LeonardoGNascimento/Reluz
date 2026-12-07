import type { ComponentMeta } from "@/lib/meta";

export const agentPlanMeta: ComponentMeta = {
  slug: "agent-plan",
  name: "Plano do agente",
  exportName: "AgentPlan",
  category: "Chat",
  description:
    "O plano do agente, passo a passo: cada tarefa abre com os arquivos que tocou, o progresso anda sozinho e o passo atual brilha.",
  preview: "center",
  replay: true,
  usage: {
    className: "",
    children: "",
  },
  notes: [
    "A prévia roda um plano de quatro passos em laço (a prop speed é só da demo). No seu código, atualize o status de cada passo e o componente anima a transição.",
    "Com followRunning o passo em execução abre e os outros fecham; clicar num passo concluído abre os itens dele até o foco mudar.",
    "Com movimento reduzido o brilho e as animações de altura são desligados; o estado continua legível. A barra tem role=progressbar.",
  ],
  presets: [],
  groups: [
    {
      title: "Comportamento",
      controls: [{ key: "followRunning", label: "Seguir o passo atual", kind: "toggle", default: true }],
    },
    {
      title: "Demonstração",
      controls: [{ key: "speed", label: "Velocidade", kind: "range", min: 0.25, max: 3, step: 0.25, default: 1 }],
    },
  ],
  props: [
    { name: "steps", type: "PlanStep[]", default: "—", description: "id, title, status (pending, running, done, failed), meta e itens com texto e arquivos." },
    { name: "title", type: "string", default: "—", description: "Título do plano." },
    { name: "subtitle", type: "string", default: "—", description: "Linha pequena embaixo do título." },
    { name: "isStreaming", type: "boolean", default: "false", description: "O plano ainda está sendo executado: o título e o passo atual brilham." },
    { name: "followRunning", type: "boolean", default: "true", description: "Abre o passo em execução e fecha os outros." },
    { name: "className", type: "string", default: "—", description: "Classes extras no cartão." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no cartão." },
  ],
};
