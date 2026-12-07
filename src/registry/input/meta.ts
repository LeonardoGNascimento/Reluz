import type { ComponentMeta } from "@/lib/meta";

export const inputMeta: ComponentMeta = {
  slug: "input",
  name: "Campo de texto",
  exportName: "Input",
  category: "Formulários",
  description:
    "Campo de texto nativo com tamanhos, adornos nas duas pontas, botão de limpar e de mostrar a senha. O foco e o erro mudam borda e anel com transição suave.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "É um <input> de verdade: todas as props nativas e o ref vão direto para ele, então funciona em <form>, com autocomplete e com validação do navegador. className vai no contêiner; use inputClassName para o <input>.",
    "Monte label e texto de ajuda por fora e ligue com htmlFor/id e aria-describedby. O erro põe aria-invalid no <input> (por invalid ou por aria-invalid) e a borda vermelha.",
    "Os botões internos entram na ordem do Tab, depois do campo. Limpar dispara o onChange como se a pessoa tivesse apagado, funcionando controlado ou não, e devolve o foco ao campo. Com movimento reduzido os botões só fazem fade.",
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
        {
          key: "type",
          label: "Tipo",
          kind: "select",
          default: "text",
          options: [
            { value: "text", label: "text" },
            { value: "email", label: "email" },
            { value: "password", label: "password" },
            { value: "number", label: "number" },
            { value: "search", label: "search" },
            { value: "tel", label: "tel" },
            { value: "url", label: "url" },
          ],
        },
        {
          key: "adornment",
          label: "Adorno",
          kind: "select",
          default: "icon",
          options: [
            { value: "none", label: "Nenhum" },
            { value: "icon", label: "Ícone à esquerda" },
            { value: "prefix", label: "Prefixo R$" },
            { value: "suffix", label: "Sufixo kg" },
          ],
        },
        { key: "placeholder", label: "Placeholder", kind: "text", default: "voce@empresa.com.br" },
      ],
    },
    {
      title: "Estados",
      controls: [
        { key: "clearable", label: "Botão de limpar", kind: "toggle", default: true },
        { key: "invalid", label: "Erro", kind: "toggle", default: false },
        { key: "disabled", label: "Desabilitado", kind: "toggle", default: false },
        { key: "readOnly", label: "Somente leitura", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Altura e texto: 32px/13px, 36px/14px e 40px/14px." },
    { name: "type", type: "string", default: '"text"', description: "Qualquer tipo nativo. Em password aparece o botão de mostrar senha." },
    { name: "invalid", type: "boolean", default: "false", description: "Borda vermelha e aria-invalid. aria-invalid passado direto também vale." },
    { name: "startAdornment", type: "ReactNode", default: "—", description: "Antes do texto: ícone (svg ganha 16px) ou texto como \"R$\"." },
    { name: "endAdornment", type: "ReactNode", default: "—", description: "Depois do texto e dos botões internos: ícone ou sufixo." },
    { name: "clearable", type: "boolean", default: "false", description: "Mostra o botão de limpar enquanto há texto (não aparece desabilitado ou somente leitura)." },
    { name: "onClear", type: "() => void", default: "—", description: "Chamado depois de limpar pelo botão (o onChange também dispara)." },
    { name: "passwordToggle", type: "boolean", default: "true", description: "Botão de mostrar/ocultar quando type=\"password\"." },
    { name: "labels", type: "{ clear?, show?, hide? }", default: "Limpar / Mostrar senha / Ocultar senha", description: "Rótulos acessíveis dos botões internos." },
    { name: "value / defaultValue / onChange", type: "nativas", default: "—", description: "Controlado ou não controlado, como num <input>." },
    { name: "disabled / readOnly", type: "boolean", default: "false", description: "Desabilitado fica a 50% e sem foco; somente leitura troca o fundo e mantém o foco." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner com borda." },
    { name: "inputClassName", type: "string", default: "—", description: "Classes extras no <input>." },
    { name: "ref", type: "Ref<HTMLInputElement>", default: "—", description: "Aponta para o <input> nativo." },
    { name: "...props", type: "InputHTMLAttributes", default: "—", description: "name, id, required, min, max, pattern, autoComplete, aria-*, onFocus, onKeyDown… vão para o <input>." },
  ],
};
