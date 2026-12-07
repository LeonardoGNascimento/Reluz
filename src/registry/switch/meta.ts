import type { ComponentMeta } from "@/lib/meta";

export const switchMeta: ComponentMeta = {
  slug: "switch",
  name: "Interruptor",
  exportName: "Switch",
  category: "Formulários",
  description:
    "Interruptor liga/desliga no padrão APG Switch: um <button role=\"switch\"> com aria-checked. O botão desliza com mola curta e estica de leve enquanto é pressionado; label, descrição e ícones são opcionais.",
  preview: "center",
  usage: { className: "", children: "" },
  notes: [
    "É um <button> com role=\"switch\" e aria-checked: Tab foca, Espaço e Enter alternam, e o clique no label também. Em <form>, name/value geram um <input type=\"hidden\"> que só existe (e só é enviado) quando está ligado.",
    "Use checked + onCheckedChange para controlar, ou defaultChecked para deixar o interruptor cuidar do estado. A descrição entra em aria-describedby junto com o que você passar.",
    "Com movimento reduzido o botão troca de lado sem mola e sem esticar. Para listas de preferências, use labelPosition=\"left\" com className=\"w-full justify-between\" e envolva tudo num <fieldset> com <legend>.",
  ],
  presets: [],
  groups: [
    {
      title: "Interruptor",
      controls: [
        {
          key: "size",
          label: "Tamanho",
          kind: "select",
          default: "md",
          options: [
            { value: "sm", label: "Pequeno (32×20)" },
            { value: "md", label: "Médio (40×24)" },
          ],
        },
        {
          key: "labelPosition",
          label: "Texto",
          kind: "select",
          default: "left",
          options: [
            { value: "left", label: "À esquerda" },
            { value: "right", label: "À direita" },
          ],
        },
        { key: "showDescription", label: "Descrição", kind: "toggle", default: true },
        { key: "showIcons", label: "Ícones no botão", kind: "toggle", default: false },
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
    { name: "checked", type: "boolean", default: "—", description: "Estado controlado." },
    { name: "defaultChecked", type: "boolean", default: "false", description: "Estado inicial quando não controlado." },
    { name: "onCheckedChange", type: "(checked: boolean) => void", default: "—", description: "Chamado ao clicar, ou ao usar Espaço ou Enter." },
    { name: "label", type: "ReactNode", default: "—", description: "Texto ao lado, num <label> ligado ao botão: clicar nele alterna." },
    { name: "description", type: "ReactNode", default: "—", description: "Texto de apoio abaixo do label; vai em aria-describedby." },
    { name: "labelPosition", type: '"left" | "right"', default: '"right"', description: "Lado em que o texto fica em relação ao interruptor." },
    { name: "size", type: '"sm" | "md"', default: '"md"', description: "Trilha de 32×20px com botão de 14px, ou 40×24px com botão de 18px." },
    { name: "checkedIcon", type: "ReactNode", default: "—", description: "Ícone dentro do botão quando ligado (use um SVG com currentColor)." },
    { name: "uncheckedIcon", type: "ReactNode", default: "—", description: "Ícone dentro do botão quando desligado." },
    { name: "invalid", type: "boolean", default: "false", description: "Borda vermelha e aria-invalid. aria-invalid passado direto também vale." },
    { name: "disabled", type: "boolean", default: "false", description: "50% de opacidade, fora da ordem do Tab e sem clique." },
    { name: "name / value", type: "string", default: "— / \"on\"", description: "Campo enviado pelo <form> somente quando ligado, via input oculto." },
    { name: "required", type: "boolean", default: "false", description: "Vira aria-required; o botão não participa da validação nativa do formulário." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner (interruptor + texto)." },
    { name: "trackClassName", type: "string", default: "—", description: "Classes extras na trilha." },
    { name: "ref", type: "Ref<HTMLButtonElement>", default: "—", description: "Aponta para o <button>." },
    { name: "...props", type: "ButtonHTMLAttributes", default: "—", description: "id, aria-*, onFocus, onBlur, onKeyDown… vão para o <button>." },
  ],
};
