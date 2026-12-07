import type { ComponentMeta } from "@/lib/meta";

export const toolCallMeta: ComponentMeta = {
  slug: "tool-call",
  name: "Chamada de ferramenta",
  exportName: "ToolCall",
  category: "Chat",
  description:
    "Cartão de uma chamada de ferramenta de agente com estado vivo: parâmetros, faixa de aprovação quando a ação é arriscada, rodando, resultado ou erro. Abre e fecha para mostrar entrada e saída.",
  preview: "center",
  replay: true,
  usage: {
    className: "",
  },
  notes: [
    "O componente só desenha o estado que você passa em state; quem conduz o ciclo (preparando, aprovação, rodando, resultado) é o seu código. A prévia roda um ciclo de exemplo.",
    "Objeto em input/output vira JSON realçado; string vira texto de código. Com state=\"input-streaming\" aparece um cursor piscando depois da entrada.",
    "onRespond(true | false) dispara pelos botões Permitir e Negar. Com movimento reduzido o brilho do título e o giro param e a altura não anima.",
  ],
  presets: [],
  groups: [
    {
      title: "Comportamento",
      controls: [{ key: "approval", label: "Pedir aprovação", kind: "toggle", default: true }],
    },
  ],
  props: [
    { name: "tool", type: "string", default: "—", description: "Nome técnico da ferramenta, em fonte mono sob o título." },
    { name: "title", type: "string", default: "—", description: "Título legível da ação. Sem ele, mostra o nome da ferramenta." },
    {
      name: "state",
      type: "ToolState",
      default: "—",
      description: "input-streaming, approval-requested, running, output-available, output-error ou output-denied.",
    },
    { name: "input", type: "unknown", default: "—", description: "Parâmetros. Objeto vira JSON realçado, string vira código." },
    { name: "output", type: "unknown", default: "—", description: "Resultado, mostrado em output-available. Objeto vira JSON, string vira código." },
    { name: "error", type: "string", default: "—", description: "Mensagem mostrada em output-error." },
    { name: "warning", type: "ReactNode", default: "aviso genérico", description: "Texto da faixa de aprovação." },
    { name: "duration", type: "string", default: "—", description: "Duração exibida ao concluir, ex.: \"1.8s\"." },
    { name: "icon", type: "ReactNode", default: "ícone genérico", description: "Ícone da ferramenta no quadrado do cabeçalho." },
    { name: "defaultOpen", type: "boolean", default: "true", description: "Se o corpo começa aberto." },
    { name: "onRespond", type: "(ok: boolean) => void", default: "—", description: "Permitir (true) ou negar (false) quando pede aprovação." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner." },
  ],
};
