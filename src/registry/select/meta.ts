import type { ComponentMeta } from "@/lib/meta";

export const selectMeta: ComponentMeta = {
  slug: "select",
  name: "Seleção",
  exportName: "Select",
  category: "Formulários",
  description:
    "Lista de escolha customizada, no padrão Select-Only Combobox do WAI-ARIA: gatilho com valor e seta, lista flutuante que vira para cima quando não cabe, grupos com rótulo, opções desabilitadas e busca por digitação. Mesmas bordas, foco e medidas do Campo de texto.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "Segue o padrão APG: o foco fica no gatilho (role=combobox) e a opção ativa é apontada por aria-activedescendant na lista (role=listbox, opções com aria-selected). Teclado: setas, Home/End, PageUp/PageDown, Enter ou Espaço escolhem, Esc fecha, Tab confirma a opção ativa, Alt+↑ escolhe e fecha, e digitar letras pula para a opção que começa com elas.",
    "name cria um input oculto para o <form> nativo; com required ele vira um campo de texto invisível para a validação do navegador funcionar. O reset do formulário volta ao defaultValue. Para controlar, passe value e onValueChange; o rótulo e o texto de ajuda ficam por fora, ligados por htmlFor/id e aria-describedby.",
    "A lista vai para o document.body (portal) com posição própria: abre para baixo, vira para cima se faltar espaço, tem a largura do gatilho e acompanha rolagem e redimensionamento. Com prefers-reduced-motion a animação de abrir usa só opacidade.",
  ],
  presets: [],
  groups: [
    {
      title: "Campo",
      controls: [
        {
          key: "size",
          label: "Tamanho",
          kind: "select",
          default: "md",
          options: [
            { value: "sm", label: "Pequeno (32px)" },
            { value: "md", label: "Médio (36px)" },
            { value: "lg", label: "Grande (40px)" },
          ],
        },
        { key: "placeholder", label: "Placeholder", kind: "text", default: "Selecione o tipo" },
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
    { name: "options", type: "(SelectOptionItem | SelectGroupItem)[]", default: "—", description: "Opções { value, label, disabled? } soltas e/ou grupos { label, options }. Obrigatório." },
    { name: "value / defaultValue", type: "string", default: '""', description: "Valor selecionado, controlado ou inicial. String vazia (ou fora da lista) mostra o placeholder." },
    { name: "onValueChange", type: "(value: string) => void", default: "—", description: "Chamado ao escolher uma opção diferente da atual." },
    { name: "onOpenChange", type: "(open: boolean) => void", default: "—", description: "Chamado quando a lista abre ou fecha." },
    { name: "placeholder", type: "string", default: '"Selecione…"', description: "Texto do gatilho sem seleção." },
    { name: "name", type: "string", default: "—", description: "Nome do campo no <form>; o valor vai num input oculto." },
    { name: "required", type: "boolean", default: "false", description: "Obrigatório: aria-required e validação nativa do formulário." },
    { name: "disabled", type: "boolean", default: "false", description: "50% de opacidade, sem foco e sem abrir; o campo não é enviado." },
    { name: "invalid", type: "boolean", default: "false", description: "Borda vermelha e aria-invalid." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Altura de 32, 36 ou 40px; texto 13/14/14px. As opções acompanham." },
    { name: "maxListHeight", type: "number", default: "288", description: "Altura máxima da lista em px; depois disso rola por dentro." },
    { name: "id", type: "string", default: "—", description: "id do gatilho, para o htmlFor do label." },
    { name: "aria-label / aria-labelledby / aria-describedby", type: "string", default: "—", description: "Vão para o gatilho; label e labelledby também nomeiam a lista." },
    { name: "className", type: "string", default: "—", description: "Classes extras no gatilho." },
    { name: "listClassName", type: "string", default: "—", description: "Classes extras na lista flutuante." },
    { name: "ref", type: "Ref<HTMLButtonElement>", default: "—", description: "Aponta para o botão do gatilho." },
  ],
};
