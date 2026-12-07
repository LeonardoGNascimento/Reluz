import type { ComponentMeta } from "@/lib/meta";

export const chatBubbleMeta: ComponentMeta = {
  slug: "chat-bubble",
  name: "Balão de conversa",
  exportName: "ChatBubble",
  category: "Chat",
  description:
    "Balão de 18px com o canto de quem fala em 6px. Entra subindo de leve a partir do canto de origem, com uma linha pequena de meta embaixo.",
  preview: "center",
  replay: true,
  usage: {
    className: "",
    children: "Hoje foram 3 PRs, CI verde no main e 1 deploy.",
  },
  notes: [
    "A prévia mostra a conversa inteira (pergunta, indicador de digitando, resposta); o componente é só o balão. Empilhe vários dentro de um flex-col com gap-2.5.",
    "side=\"out\" alinha à direita e usa a pérola do tema (escura no claro, clara no escuro). Com color, o texto troca para claro ou escuro conforme o fundo, se for um hex.",
    "Com movimento reduzido o balão só aparece, sem subir. animate={false} entra já no lugar.",
  ],
  presets: [],
  groups: [
    {
      title: "Aparência",
      controls: [
        {
          key: "color",
          label: "Cor de saída",
          kind: "select",
          default: "",
          options: [
            { value: "", label: "Pérola" },
            { value: "#2f5d50", label: "Musgo" },
            { value: "#3b5a9a", label: "Azul" },
            { value: "#b4452f", label: "Brasa" },
            { value: "#e8d9b5", label: "Areia" },
          ],
        },
      ],
    },
    {
      title: "Movimento",
      controls: [{ key: "animate", label: "Entrar subindo", kind: "toggle", default: true }],
    },
  ],
  props: [
    { name: "side", type: '"in" | "out"', default: '"in"', description: "Quem fala: in é recebida (esquerda), out é enviada (direita)." },
    { name: "color", type: "string", default: "—", description: "Fundo do balão de saída. Sem valor, usa a pérola do tema." },
    { name: "meta", type: "ReactNode", default: "—", description: "Linha pequena embaixo do balão." },
    { name: "animate", type: "boolean", default: "true", description: "Entra subindo de leve." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner do balão." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no contêiner do balão." },
    { name: "children", type: "ReactNode", default: "—", description: "O texto da mensagem." },
  ],
};
