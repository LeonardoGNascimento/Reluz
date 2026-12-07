import type { ComponentMeta } from "@/lib/meta";

export const toolRingMeta: ComponentMeta = {
  slug: "tool-ring",
  name: "Anel de Ferramentas",
  exportName: "ToolRing",
  category: "Logos",
  description:
    "Logos que chegam da câmera e formam um anel em volta do título conforme a rolagem, e voltam a passar pela câmera na saída. Cada logo vem de uma profundidade e entra com desfoque.",
  preview: "fill",
  usage: {
    className: "h-[620px]",
    children: '<ToolRingHeadline title="Todas as ferramentas, uma plataforma" cta="Integrar tudo" />',
  },
  notes: [
    'Em "self" o próprio bloco rola e cabe num card. Em "page" a página rola e o palco fica preso no topo durante length alturas de tela.',
    "Os logos chegam pela prop items (nome, ícone SVG e, se quiser, bg/fg). A lista padrão é de marcas fictícias, só para a prévia.",
    "Com movimento reduzido o anel aparece já formado e sem animação. progress congela num quadro; autoplay faz uma volta por conta própria.",
  ],
  presets: [],
  groups: [
    {
      title: "Movimento",
      controls: [
        {
          key: "mode",
          label: "Rolagem",
          kind: "select",
          options: [
            { value: "self", label: "Dentro do card" },
            { value: "page", label: "Na página" },
          ],
          default: "self",
        },
        { key: "autoplay", label: "Volta sozinha (s)", kind: "range", min: 0, max: 20, step: 1, default: 0 },
        { key: "length", label: "Rolagem (alturas)", kind: "range", min: 1, max: 6, step: 0.5, default: 3 },
      ],
    },
    {
      title: "Conteúdo",
      controls: [
        { key: "title", label: "Título", kind: "text", default: "Todas as ferramentas, uma plataforma" },
        {
          key: "text",
          label: "Texto de apoio",
          kind: "text",
          default: "Conecte as ferramentas que você já usa e mantenha tudo em sincronia sem trabalho extra.",
        },
        { key: "cta", label: "Botão", kind: "text", default: "Integrar tudo" },
        { key: "accent", label: "Cor do botão", kind: "color", default: "#581cf0" },
        { key: "hint", label: "Dica de rolagem", kind: "text", default: "Role para baixo" },
      ],
    },
    {
      title: "Anel",
      controls: [
        { key: "count", label: "Quantidade", kind: "range", min: 6, max: 42, step: 1, default: 42 },
        { key: "size", label: "Tamanho do logo", kind: "range", min: 20, max: 64, step: 1, default: 36 },
        { key: "spread", label: "Abertura do anel", kind: "range", min: 0.6, max: 1.2, step: 0.05, default: 1 },
        { key: "blur", label: "Desfoque perto da câmera", kind: "range", min: 0, max: 14, step: 1, default: 7 },
      ],
    },
  ],
  props: [
    { name: "items", type: "{ name, icon, bg?, fg? }[]", default: "TOOL_RING_ITEMS", description: "Os logos. Com bg, o logo ganha um círculo dessa cor e o ícone fica de uma cor só (fg, padrão branco). Sem bg, o ícone fica solto, com as próprias cores." },
    { name: "children", type: "ReactNode", default: "—", description: "O miolo do anel. Sem filhos, usa title, text, cta e accent. ToolRingHeadline traz o mesmo miolo pronto." },
    { name: "mode", type: '"self" | "page"', default: '"self"', description: '"self": o bloco rola sozinho, cabe num card. "page": a página rola e o palco fica preso no topo.' },
    { name: "length", type: "number", default: "3", description: "Quantas alturas de palco a rolagem leva do começo ao fim." },
    { name: "height", type: "number | string", default: "—", description: 'Altura do palco no modo "self". Sem valor, vale a do className (ou a do pai) e, no mínimo, 320px.' },
    { name: "autoplay", type: "number", default: "0", description: "Segundos de uma volta sozinha (chegada e saída). 0 deixa a rolagem mandar." },
    { name: "progress", type: "number", default: "—", description: "Congela num quadro, de 0 a 1. 0,5 mostra o anel formado." },
    { name: "size", type: "number", default: "36", description: "Tamanho base de cada logo, em px." },
    { name: "spread", type: "number", default: "1", description: "Quanto o anel abre: 1 quase encosta nas bordas." },
    { name: "blur", type: "number", default: "7", description: "Desfoque máximo, em px, dos logos colados na câmera." },
    { name: "hint", type: "string", default: '"Role para baixo"', description: "Texto pequeno que some quando a rolagem começa. Vazio esconde." },
    { name: "count", type: "number", default: "todos", description: "Quantos logos usar da lista." },
    { name: "title", type: "string", default: '"Todas as ferramentas, uma plataforma"', description: "Título do miolo padrão." },
    { name: "text", type: "string", default: "—", description: "Texto de apoio do miolo padrão." },
    { name: "cta", type: "string", default: '"Integrar tudo"', description: "Texto do botão do miolo padrão. Vazio esconde o botão." },
    { name: "accent", type: "string", default: '"#581cf0"', description: "Cor do botão do miolo padrão." },
  ],
};
