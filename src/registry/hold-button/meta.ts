import type { ComponentMeta } from "@/lib/meta";

export const holdButtonMeta: ComponentMeta = {
  slug: "hold-button",
  name: "Segurar para confirmar",
  exportName: "HoldButton",
  category: "Botões",
  description:
    "Botão para ações destrutivas: só confirma depois de segurado pelo tempo definido. Um preenchimento varre o botão e, se soltar antes, volta com mola.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "Funciona com ponteiro e com teclado: segure Espaço ou Enter. Perder o foco ou soltar antes cancela.",
    "O progresso é anunciado por aria-live. Com movimento reduzido, não há pressão nem mola, só o preenchimento.",
    "onConfirm dispara uma vez por ciclo; depois de resetAfter ms o botão volta ao estado inicial.",
  ],
  presets: [
    { name: "Excluir", values: { label: "Segure para excluir", holdingLabel: "Continue segurando", doneLabel: "Excluído", tone: "danger" } },
    { name: "Publicar", values: { label: "Segure para publicar", holdingLabel: "Publicando", doneLabel: "Publicado", tone: "neutral" } },
  ],
  groups: [
    {
      title: "Textos",
      controls: [
        { key: "label", label: "Rótulo", kind: "text", default: "Segure para excluir" },
        { key: "holdingLabel", label: "Enquanto segura", kind: "text", default: "Continue segurando" },
        { key: "doneLabel", label: "Concluído", kind: "text", default: "Excluído" },
      ],
    },
    {
      title: "Comportamento",
      controls: [
        { key: "duration", label: "Tempo de segurar (ms)", kind: "range", min: 300, max: 3000, step: 50, default: 1200 },
        { key: "resetAfter", label: "Voltar após (ms)", kind: "range", min: 500, max: 5000, step: 100, default: 1800 },
        { key: "disabled", label: "Desativado", kind: "toggle", default: false },
      ],
    },
    {
      title: "Aparência",
      controls: [
        {
          key: "tone",
          label: "Tom",
          kind: "select",
          options: [
            { value: "danger", label: "Perigo" },
            { value: "neutral", label: "Neutro" },
          ],
          default: "danger",
        },
        {
          key: "size",
          label: "Tamanho",
          kind: "select",
          options: [
            { value: "sm", label: "Pequeno" },
            { value: "md", label: "Médio" },
            { value: "lg", label: "Grande" },
          ],
          default: "md",
        },
      ],
    },
  ],
  props: [
    { name: "label", type: "string", default: '"Segure para excluir"', description: "Rótulo em repouso." },
    { name: "holdingLabel", type: "string", default: "label", description: "Rótulo enquanto o botão está sendo segurado." },
    { name: "doneLabel", type: "string", default: '"Excluído"', description: "Rótulo do estado concluído, com o check desenhado." },
    { name: "duration", type: "number", default: "1200", description: "Quanto tempo segurar até confirmar, em ms." },
    { name: "resetAfter", type: "number", default: "1800", description: "Tempo até voltar ao estado inicial depois de confirmar, em ms." },
    { name: "tone", type: '"neutral" | "danger"', default: '"danger"', description: "Paleta do botão e do preenchimento." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Tamanho do botão." },
    { name: "disabled", type: "boolean", default: "false", description: "Desativa a interação." },
    { name: "onConfirm", type: "() => void", default: "—", description: "Chamado quando o preenchimento completa." },
    { name: "className", type: "string", default: "—", description: "Classes extras no botão." },
  ],
};
