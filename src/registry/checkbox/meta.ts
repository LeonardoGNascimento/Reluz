import type { ComponentMeta } from "@/lib/meta";

export const checkboxMeta: ComponentMeta = {
  slug: "checkbox",
  name: "Caixa de seleção",
  exportName: "Checkbox",
  category: "Formulários",
  description:
    "Caixa de seleção sobre um <input type=\"checkbox\"> de verdade, com label clicável, descrição opcional e estado indeterminado. O check e o traço são desenhados com pathLength quando o estado muda.",
  preview: "center",
  usage: { className: "", children: "" },
  notes: [
    "O <input> nativo fica por cima da caixa, invisível: Tab, Espaço, clique no label, <form>, required e name/value funcionam como no navegador. O estado indeterminado ajusta input.indeterminate e aria-checked=\"mixed\".",
    "Passe checked={true | false | \"indeterminate\"} com onCheckedChange para controlar, ou defaultChecked para deixar a caixa cuidar do estado. Clicar no indeterminado marca (true). O \"selecionar todos\" da prévia mostra o padrão: indeterminate quando só parte da lista está marcada.",
    "A descrição entra em aria-describedby junto com o que você passar. Com movimento reduzido o check aparece sem animação. Em lista, envolva as opções num <fieldset> com <legend>.",
  ],
  presets: [],
  groups: [
    {
      title: "Caixa",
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
    { name: "checked", type: 'boolean | "indeterminate"', default: "—", description: "Estado controlado. \"indeterminate\" mostra o traço e aria-checked=\"mixed\"." },
    { name: "defaultChecked", type: 'boolean | "indeterminate"', default: "false", description: "Estado inicial quando não controlado." },
    { name: "onCheckedChange", type: "(checked: boolean) => void", default: "—", description: "Chamado ao clicar ou usar Espaço. Vindo do indeterminado, entrega true." },
    { name: "label", type: "ReactNode", default: "—", description: "Texto ao lado, num <label> ligado ao input: clicar nele alterna." },
    { name: "description", type: "ReactNode", default: "—", description: "Texto de apoio abaixo do label; vai em aria-describedby." },
    { name: "size", type: '"sm" | "md"', default: '"md"', description: "Caixa de 16px com texto 13px, ou 18px com texto 14px." },
    { name: "invalid", type: "boolean", default: "false", description: "Borda vermelha e aria-invalid. aria-invalid passado direto também vale." },
    { name: "disabled", type: "boolean", default: "false", description: "50% de opacidade, fora da ordem do Tab e sem clique." },
    { name: "name / value", type: "string", default: "—", description: "Enviados pelo <form> quando marcada (value padrão do navegador é \"on\")." },
    { name: "required", type: "boolean", default: "false", description: "Validação nativa do formulário." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner (caixa + texto)." },
    { name: "boxClassName", type: "string", default: "—", description: "Classes extras na caixa desenhada." },
    { name: "ref", type: "Ref<HTMLInputElement>", default: "—", description: "Aponta para o <input> nativo." },
    { name: "...props", type: "InputHTMLAttributes", default: "—", description: "id, aria-*, onFocus, onBlur, onChange… vão para o <input>." },
  ],
};
