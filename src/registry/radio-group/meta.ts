import type { ComponentMeta } from "@/lib/meta";

export const radioGroupMeta: ComponentMeta = {
  slug: "radio-group",
  name: "Grupo de opções",
  exportName: "RadioGroup",
  category: "Formulários",
  description:
    "Escolha de uma opção entre várias, no padrão WAI-ARIA Radio Group: setas movem e selecionam, Tab entra na opção marcada. Opções em linha ou em cartões clicáveis, com o ponto interno entrando com mola.",
  preview: "center",
  usage: { className: "", children: "" },
  notes: [
    "Segue o APG: role=\"radiogroup\" e role=\"radio\" com aria-checked, roving tabindex (Tab entra só na opção marcada, ou na primeira habilitada se nada estiver marcado) e setas que movem o foco e já selecionam, pulando as desabilitadas e voltando ao início no fim da lista.",
    "Controle com value + onValueChange, ou deixe defaultValue e o grupo guarda o estado. Com name, um <input type=\"hidden\"> leva o valor ao <form>; ele não valida required nativamente, então confira o valor na submissão (required só marca aria-required).",
    "Dê nome ao grupo com aria-labelledby (apontando para um <legend> ou título) ou aria-label. Com movimento reduzido o ponto só troca de opacidade. Na variante card, o cartão inteiro é clicável e recebe o anel de foco.",
  ],
  presets: [],
  groups: [
    {
      title: "Grupo",
      controls: [
        {
          key: "size",
          label: "Tamanho",
          kind: "select",
          default: "md",
          options: [
            { value: "sm", label: "Pequeno (16px)" },
            { value: "md", label: "Médio (18px)" },
          ],
        },
        {
          key: "orientation",
          label: "Orientação (lista simples)",
          kind: "select",
          default: "vertical",
          options: [
            { value: "vertical", label: "Vertical" },
            { value: "horizontal", label: "Horizontal" },
          ],
        },
        { key: "showDescription", label: "Descrição", kind: "toggle", default: true },
      ],
    },
    {
      title: "Estados",
      controls: [
        { key: "invalid", label: "Erro", kind: "toggle", default: false },
        { key: "disabled", label: "Desabilitado", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "value", type: "string", default: "—", description: "Valor selecionado (controlado). Vazio = nenhuma opção marcada." },
    { name: "defaultValue", type: "string", default: '""', description: "Valor inicial quando não controlado." },
    { name: "onValueChange", type: "(value: string) => void", default: "—", description: "Chamado ao selecionar por clique ou setas." },
    { name: "name", type: "string", default: "—", description: "Nome do campo enviado pelo <form>, com o valor selecionado." },
    { name: "orientation", type: '"vertical" | "horizontal"', default: '"vertical"', description: "Direção da lista. Todas as setas funcionam nas duas." },
    { name: "variant", type: '"default" | "card"', default: '"default"', description: "card desenha cada opção como cartão clicável com borda destacada quando marcada." },
    { name: "size", type: '"sm" | "md"', default: '"md"', description: "Círculo de 16px com texto 13px, ou 18px com texto 14px." },
    { name: "invalid", type: "boolean", default: "false", description: "Borda vermelha e aria-invalid no grupo. aria-invalid passado direto também vale." },
    { name: "disabled", type: "boolean", default: "false", description: "Desabilita todas as opções: 50% de opacidade e fora do Tab." },
    { name: "required", type: "boolean", default: "false", description: "Marca aria-required no grupo." },
    { name: "className", type: "string", default: "—", description: "Classes extras no grupo." },
    { name: "...props", type: "HTMLAttributes<HTMLDivElement>", default: "—", description: "aria-label, aria-labelledby, id… vão para o elemento do grupo." },
    { name: "RadioGroupItem · value", type: "string", default: "—", description: "Valor da opção. Obrigatório e único no grupo." },
    { name: "RadioGroupItem · label", type: "ReactNode", default: "—", description: "Texto da opção; clicar nele seleciona. Vira o nome acessível (aria-labelledby)." },
    { name: "RadioGroupItem · description", type: "ReactNode", default: "—", description: "Texto de apoio abaixo do label; vai em aria-describedby." },
    { name: "RadioGroupItem · aside", type: "ReactNode", default: "—", description: "Conteúdo à direita (ex.: preço). Só aparece na variante card." },
    { name: "RadioGroupItem · disabled", type: "boolean", default: "false", description: "Desabilita só esta opção; as setas a pulam." },
    { name: "RadioGroupItem · className", type: "string", default: "—", description: "Classes extras na linha ou no cartão da opção." },
    { name: "RadioGroupItem · ref / ...props", type: "Ref<HTMLButtonElement>", default: "—", description: "Aponta para o <button role=\"radio\">; id, aria-*, onFocus… vão para ele." },
  ],
};
