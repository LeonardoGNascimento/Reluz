import type { ComponentMeta } from "@/lib/meta";

export const promptInputMeta: ComponentMeta = {
  slug: "prompt-input",
  name: "Caixa de prompt",
  exportName: "PromptInput",
  category: "Chat",
  description:
    "A caixa de prompt de um produto de agente: anexos, comandos com /, seletor de modelo com esforço e o botão que vira Parar enquanto o agente responde.",
  preview: "center",
  replay: true,
  usage: { className: "" },
  notes: [
    "Devolva uma promise em onSubmit: o botão vira Parar e a linha \"respondendo\" brilha até ela terminar. Parar e Esc disparam o signal recebido e onStop.",
    "Os anexos vêm do clipe, de arrastar arquivos para a caixa e de colar. Controle o texto e os anexos de fora com value e attachments, ou deixe a caixa cuidar sozinha.",
    "O menu de comandos abre quando o texto começa com /. A prévia roda um roteiro de exemplo (o do controle \"Roteiro sozinho\") que para assim que você mexe nela. Com movimento reduzido as transições viram fades curtos.",
  ],
  presets: [],
  groups: [
    {
      title: "Prévia",
      controls: [
        { key: "autoplay", label: "Roteiro sozinho", kind: "toggle", default: true },
        {
          key: "defaultModel",
          label: "Modelo inicial",
          kind: "select",
          default: "aurora",
          options: [
            { value: "aurora", label: "Aurora Pro" },
            { value: "brisa", label: "Brisa" },
            { value: "cedro", label: "Cedro Visão" },
            { value: "dune", label: "Dune Lite" },
          ],
        },
      ],
    },
  ],
  props: [
    { name: "models", type: "PromptModel[]", default: "4 modelos de exemplo", description: "id, name, description, icon (um svg), efforts e defaultEffort." },
    {
      name: "onSubmit",
      type: "(p: PromptSubmit) => unknown",
      default: "—",
      description: "Recebe texto, modelo, esforço, anexos, comando e signal. Devolva uma promise para o botão virar Parar até ela terminar.",
    },
    { name: "onStop", type: "() => void", default: "—", description: "Chamado quando a pessoa aperta Parar ou Esc." },
    { name: "commands", type: "PromptCommand[]", default: "4 comandos de exemplo", description: "O menu que abre com / no começo do texto. [] desliga." },
    { name: "value / onValueChange", type: "string", default: "—", description: "Texto controlado, opcional." },
    {
      name: "attachments / onAttachmentsChange",
      type: "PromptAttachment[]",
      default: "—",
      description: "Anexos controlados, opcional. Vêm do clipe, do arrastar e do colar.",
    },
    { name: "defaultModel", type: "string", default: "primeiro modelo", description: "id do modelo inicial." },
    {
      name: "respondingLabel",
      type: "(m: PromptModel) => string",
      default: "\"<modelo> está respondendo…\"",
      description: "A linha que brilha no topo enquanto responde.",
    },
    { name: "placeholder", type: "string", default: "\"Peça algo ao agente… use / para comandos\"", description: "Texto do campo vazio." },
    { name: "ref", type: "Ref<PromptInputHandle>", default: "—", description: "submit(), stop() e focus() por fora." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner (largura máxima de 560px)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no contêiner." },
  ],
};
