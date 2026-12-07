import type { ComponentMeta } from "@/lib/meta";

export const encryptedCardMeta: ComponentMeta = {
  slug: "encrypted-card",
  name: "Cartão cifrado",
  exportName: "EncryptedCard",
  category: "Cards",
  description:
    "Cartão que embaralha uma matriz de caracteres ao redor do ponteiro. Ao passar o mouse, um degradê circular revela o texto cifrado, que se renova a cada movimento.",
  preview: "center",
  usage: { className: "mx-auto" },
  notes: [
    "O texto embaralhado é só decoração e fica oculto para leitores de tela; o conteúdo real do cartão é o rótulo, o título e a legenda.",
    "Com o sistema pedindo menos movimento, a matriz fica fixa: só o círculo de revelação acompanha o ponteiro.",
    "A cor do texto vem do contexto (currentColor) e o disco central troca de claro para escuro com a classe dark.",
  ],
  presets: [
    { name: "Verde e azul", values: { from: "#22c55e", to: "#1d4ed8" } },
    { name: "Brasa", values: { from: "#f59e0b", to: "#dc2626" } },
    { name: "Orquídea", values: { from: "#ec4899", to: "#6366f1" } },
    { name: "Gelo", values: { from: "#67e8f9", to: "#3b82f6" } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "label", label: "Rótulo", kind: "text", default: "SEGURO" },
        { key: "heading", label: "Título", kind: "text", default: "Segurança corporativa" },
        { key: "caption", label: "Legenda", kind: "text", default: "Explorar infraestrutura cifrada" },
      ],
    },
    {
      title: "Cores",
      controls: [
        { key: "from", label: "Início do degradê", kind: "color", default: "#22c55e" },
        { key: "to", label: "Fim do degradê", kind: "color", default: "#1d4ed8" },
      ],
    },
    {
      title: "Efeito",
      controls: [
        { key: "radius", label: "Raio de revelação", kind: "range", min: 80, max: 400, step: 10, default: 250 },
        { key: "characters", label: "Caracteres", kind: "range", min: 200, max: 2500, step: 100, default: 1500 },
      ],
    },
  ],
  props: [
    { name: "label", type: "string", default: '"SEGURO"', description: "Palavra grande no centro, sobre o disco." },
    { name: "heading", type: "string", default: '"Segurança corporativa"', description: "Título pequeno abaixo da área de efeito." },
    { name: "caption", type: "string", default: '"Explorar infraestrutura cifrada"', description: "Texto da pílula no rodapé." },
    { name: "from", type: "string", default: '"#22c55e"', description: "Cor inicial do degradê revelado pelo ponteiro." },
    { name: "to", type: "string", default: '"#1d4ed8"', description: "Cor final do degradê." },
    { name: "radius", type: "number", default: "250", description: "Raio da zona de revelação em torno do ponteiro, em px." },
    { name: "characters", type: "number", default: "1500", description: "Quantidade de caracteres da matriz embaralhada." },
    { name: "className", type: "string", default: "—", description: "Classes extras no cartão." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilos extras no cartão." },
  ],
};
