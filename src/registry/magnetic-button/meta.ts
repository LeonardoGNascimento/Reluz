import type { ComponentMeta } from "@/lib/meta";

export const magneticButtonMeta: ComponentMeta = {
  slug: "magnetic-button",
  name: "Magnético",
  exportName: "MagneticButton",
  category: "Botões",
  description:
    "Botão que é puxado pelo ponteiro quando ele chega perto. O corpo e o rótulo seguem em ritmos diferentes, e ao pressionar ele encolhe e volta com mola.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "O raio é medido a partir do centro do botão, mesmo com o ponteiro fora dele. Toque em tela touch não atrai.",
    "Com movimento reduzido, a atração e o encolher são desligados.",
    "Passe children para trocar o conteúdo (ícone, texto composto) mantendo o efeito.",
  ],
  presets: [
    { name: "Suave", values: { strength: 0.3, radius: 120, stiffness: 160, damping: 18 } },
    { name: "Elástico", values: { strength: 0.55, radius: 180, stiffness: 260, damping: 11 } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "label", label: "Rótulo", kind: "text", default: "Começar agora" },
        { key: "arrow", label: "Seta", kind: "toggle", default: true },
      ],
    },
    {
      title: "Atração",
      controls: [
        { key: "strength", label: "Força", kind: "range", min: 0, max: 1, step: 0.05, default: 0.4 },
        { key: "radius", label: "Raio (px)", kind: "range", min: 40, max: 300, step: 10, default: 140 },
        { key: "stiffness", label: "Rigidez", kind: "range", min: 60, max: 400, step: 10, default: 220 },
        { key: "damping", label: "Amortecimento", kind: "range", min: 6, max: 40, step: 1, default: 16 },
      ],
    },
    {
      title: "Aparência",
      controls: [
        {
          key: "variant",
          label: "Variante",
          kind: "select",
          options: [
            { value: "solid", label: "Sólido" },
            { value: "outline", label: "Contorno" },
            { value: "ghost", label: "Suave" },
          ],
          default: "solid",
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
    { name: "label", type: "string", default: '"Começar agora"', description: "Texto do botão." },
    { name: "arrow", type: "boolean", default: "true", description: "Mostra a seta ao lado do rótulo." },
    { name: "children", type: "ReactNode", default: "—", description: "Conteúdo próprio; substitui rótulo e seta." },
    { name: "strength", type: "number", default: "0.4", description: "Fração do deslocamento do ponteiro que o botão acompanha." },
    { name: "radius", type: "number", default: "140", description: "Raio de atração em px, a partir do centro do botão." },
    { name: "variant", type: '"solid" | "outline" | "ghost"', default: '"solid"', description: "Estilo do botão." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Tamanho do botão." },
    { name: "stiffness", type: "number", default: "220", description: "Rigidez da mola do movimento." },
    { name: "damping", type: "number", default: "16", description: "Amortecimento da mola; menor = mais elástico." },
    { name: "disabled", type: "boolean", default: "false", description: "Desativa o botão e a atração." },
    { name: "onClick", type: "MouseEventHandler<HTMLButtonElement>", default: "—", description: "Chamado ao clicar." },
    { name: "className", type: "string", default: "—", description: "Classes extras no botão." },
  ],
};
