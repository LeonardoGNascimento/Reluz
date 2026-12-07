import type { ComponentMeta } from "@/lib/meta";

export const textareaMeta: ComponentMeta = {
  slug: "textarea",
  name: "Área de texto",
  exportName: "Textarea",
  category: "Formulários",
  description:
    "Área de texto nativa com altura automática opcional, contador de caracteres ligado a maxLength e estados de erro, desabilitado e somente leitura. Mesmas bordas, foco e medidas do Campo de texto.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "É um <textarea> de verdade: props nativas e ref vão direto para ele, então funciona em <form>, com autocomplete e validação do navegador (required, minLength). className vai na caixa com borda; wrapperClassName vai no contêiner que também guarda o contador.",
    "O contador entra no aria-describedby do campo (junto com o seu, se houver), então o leitor de tela lê \"N de M caracteres\" ao focar. Durante a digitação o aviso é falado só quando restam 10% e no limite, para não narrar cada tecla. Os textos mudam em labels.",
    "Com autoResize a altura segue o texto entre minRows e maxRows (passou do teto, rola por dentro) e recalcula quando a largura muda. A alça vertical some nesse modo, porque a altura é do conteúdo. Monte label e texto de ajuda por fora, ligados por htmlFor/id e aria-describedby.",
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
        { key: "rows", label: "Linhas", kind: "range", min: 1, max: 10, step: 1, default: 3 },
        {
          key: "resize",
          label: "Alça de redimensionar",
          kind: "select",
          default: "vertical",
          options: [
            { value: "none", label: "Nenhuma" },
            { value: "vertical", label: "Vertical" },
            { value: "horizontal", label: "Horizontal" },
            { value: "both", label: "Os dois" },
          ],
        },
        { key: "maxLength", label: "Limite de caracteres (0 = sem)", kind: "range", min: 0, max: 500, step: 10, default: 200 },
        { key: "placeholder", label: "Placeholder", kind: "text", default: "Conte o que aconteceu…" },
      ],
    },
    {
      title: "Altura automática",
      controls: [
        { key: "autoResize", label: "Altura automática", kind: "toggle", default: false },
        { key: "minRows", label: "Mínimo de linhas", kind: "range", min: 1, max: 6, step: 1, default: 2 },
        { key: "maxRows", label: "Máximo de linhas", kind: "range", min: 2, max: 12, step: 1, default: 6 },
      ],
    },
    {
      title: "Estados",
      controls: [
        { key: "invalid", label: "Erro", kind: "toggle", default: false },
        { key: "disabled", label: "Desabilitado", kind: "toggle", default: false },
        { key: "readOnly", label: "Somente leitura", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Texto 13/14/14px e respiro interno; uma linha mede 32, 36 ou 40px." },
    { name: "rows", type: "number", default: "3", description: "Linhas visíveis quando autoResize está desligado." },
    { name: "autoResize", type: "boolean", default: "false", description: "A altura acompanha o texto, entre minRows e maxRows." },
    { name: "minRows", type: "number", default: "2", description: "Mínimo de linhas com autoResize (também é o rows renderizado no servidor)." },
    { name: "maxRows", type: "number", default: "—", description: "Máximo de linhas com autoResize; depois disso rola por dentro. Sem valor, sem teto." },
    { name: "resize", type: '"none" | "vertical" | "horizontal" | "both"', default: '"vertical"', description: "Alça de redimensionar. Com autoResize, vertical vira none e both vira horizontal." },
    { name: "maxLength", type: "number", default: "—", description: "Limite nativo de caracteres; liga o contador \"12/200\", anunciado em aria-describedby." },
    { name: "showCount", type: "boolean", default: "true com maxLength", description: "Mostra o contador. Sem maxLength mostra só a contagem." },
    { name: "labels", type: "{ count?, remaining?, limit? }", default: "português", description: "Funções que geram os textos lidos pelo leitor de tela: \"N de M caracteres\", \"Restam N caracteres\", \"Limite de M caracteres atingido\"." },
    { name: "invalid", type: "boolean", default: "false", description: "Borda vermelha e aria-invalid. aria-invalid passado direto também vale." },
    { name: "value / defaultValue / onChange", type: "nativas", default: "—", description: "Controlado ou não controlado, como num <textarea>. O contador acompanha os dois." },
    { name: "disabled / readOnly", type: "boolean", default: "false", description: "Desabilitado fica a 50% e sem foco; somente leitura troca o fundo e mantém o foco." },
    { name: "className", type: "string", default: "—", description: "Classes extras no <textarea>." },
    { name: "wrapperClassName", type: "string", default: "—", description: "Classes extras no contêiner do campo e do contador." },
    { name: "ref", type: "Ref<HTMLTextAreaElement>", default: "—", description: "Aponta para o <textarea> nativo." },
    { name: "...props", type: "TextareaHTMLAttributes", default: "—", description: "name, id, required, minLength, placeholder, aria-*, onFocus, onKeyDown… vão para o <textarea>." },
  ],
};
