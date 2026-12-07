import type { ComponentMeta } from "@/lib/meta";

export const buttonMeta: ComponentMeta = {
  slug: "button",
  name: "Botão",
  exportName: "Button",
  category: "Botões",
  description:
    "Botão básico do kit, com seis variantes, três alturas e um modo quadrado para ícone. Pode virar link com as=\"a\", mostra spinner sem mudar de largura e afunda de leve ao ser pressionado.",
  preview: "center",
  usage: { children: "Salvar alterações" },
  notes: [
    "Carregando, o botão continua focável mas ignora cliques e envio de formulário; expõe aria-busy e aria-disabled. Desabilitado usa o atributo nativo (anchor usa aria-disabled e sai da ordem de Tab).",
    "No tamanho icon passe aria-label: sem texto visível o leitor de tela não tem nome para ler.",
    "A mola do toque é desligada com prefers-reduced-motion. Cores vêm só dos tokens de reluz.css.",
  ],
  presets: [
    { name: "Primário", values: { variant: "primary", size: "md", loading: false, disabled: false } },
    { name: "Perigo", values: { variant: "danger", size: "md", loading: false, disabled: false, children: "Excluir conta" } },
    { name: "Carregando", values: { variant: "primary", size: "md", loading: true, disabled: false, children: "Salvando" } },
  ],
  groups: [
    {
      title: "Aparência",
      controls: [
        {
          key: "variant",
          label: "Variante",
          kind: "select",
          default: "primary",
          options: [
            { value: "primary", label: "Primário" },
            { value: "secondary", label: "Secundário" },
            { value: "outline", label: "Contorno" },
            { value: "ghost", label: "Fantasma" },
            { value: "danger", label: "Perigo" },
            { value: "link", label: "Link" },
          ],
        },
        {
          key: "size",
          label: "Tamanho",
          kind: "select",
          default: "md",
          options: [
            { value: "sm", label: "Pequeno (32px)" },
            { value: "md", label: "Médio (36px)" },
            { value: "lg", label: "Grande (40px)" },
            { value: "icon", label: "Ícone (quadrado)" },
          ],
        },
        { key: "children", label: "Texto", kind: "text", default: "Salvar alterações" },
      ],
    },
    {
      title: "Estado",
      controls: [
        { key: "loading", label: "Carregando", kind: "toggle", default: false },
        { key: "disabled", label: "Desabilitado", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "variant", type: '"primary" | "secondary" | "outline" | "ghost" | "danger" | "link"', default: '"primary"', description: "Estilo visual do botão." },
    { name: "size", type: '"sm" | "md" | "lg" | "icon"', default: '"md"', description: "Altura de 32, 36 ou 40px. icon é um quadrado de 36px para botão só com ícone." },
    { name: "as", type: '"button" | "a"', default: '"button"', description: 'Com "a" renderiza um link e aceita href, target e demais props de âncora.' },
    { name: "loading", type: "boolean", default: "false", description: "Troca o conteúdo por um spinner sem alterar a largura, marca aria-busy e ignora cliques." },
    { name: "disabled", type: "boolean", default: "false", description: "Desabilita o botão: opacidade reduzida, sem foco e sem clique." },
    { name: "leftIcon", type: "ReactNode", default: "—", description: "Ícone antes do texto, ajustado para 16px." },
    { name: "rightIcon", type: "ReactNode", default: "—", description: "Ícone depois do texto, ajustado para 16px." },
    { name: "type", type: '"button" | "submit" | "reset"', default: '"button"', description: "Tipo nativo do botão. O padrão evita envio acidental de formulário." },
    { name: "className", type: "string", default: "—", description: "Classes extras, mescladas depois das do botão." },
    { name: "children", type: "ReactNode", default: "—", description: "Conteúdo do botão." },
    { name: "...props", type: "ComponentProps<\"button\" | \"a\">", default: "—", description: "Demais props nativas (onClick, form, aria-*, ref…) vão para o elemento." },
  ],
};
