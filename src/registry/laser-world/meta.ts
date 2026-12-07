import type { ComponentMeta } from "@/lib/meta";

export const laserWorldMeta: ComponentMeta = {
  slug: "laser-world",
  name: "Laser World",
  exportName: "LaserWorld",
  category: "Fundos",
  description:
    "Um feixe de luz cai no topo de um planeta e corre pela curva do horizonte, enquanto uma grade fina de pontos some de cima para baixo na superfície. Planeta preto no escuro, branco no claro.",
  preview: "fill",
  replay: true,
  usage: { className: "h-svh w-full", children: "<h1>Seu conteúdo aqui</h1>" },
  notes: [
    "Com theme=\"auto\" o planeta acompanha a classe .dark da página; use \"dark\" ou \"light\" para fixar.",
    "Pausa fora da tela e mostra um quadro estático quando o sistema pede menos movimento.",
    "O feixe fica sempre no centro; o cursor só acrescenta brilho onde passa.",
  ],
  presets: [
    { name: "Índigo", values: { color: "#5b6cff" } },
    { name: "Brasa", values: { color: "#ff6a2b" } },
    { name: "Esmeralda", values: { color: "#18b87a" } },
    { name: "Rosa", values: { color: "#ff4f9a" } },
  ],
  groups: [
    {
      title: "Cena",
      controls: [
        { key: "color", label: "Cor", kind: "color", default: "#5b6cff" },
        {
          key: "theme",
          label: "Tema",
          kind: "select",
          options: [
            { value: "auto", label: "Automático" },
            { value: "dark", label: "Escuro" },
            { value: "light", label: "Claro" },
          ],
          default: "auto",
        },
        { key: "planetSize", label: "Tamanho do planeta", kind: "range", min: 0.6, max: 1.6, step: 0.05, default: 0.9 },
        { key: "horizon", label: "Altura do horizonte", kind: "range", min: 0.4, max: 0.8, step: 0.01, default: 0.62 },
        { key: "dotGap", label: "Espaço entre os pontos", kind: "range", min: 5, max: 14, step: 1, default: 7 },
      ],
    },
    {
      title: "Luz",
      controls: [
        { key: "intensity", label: "Intensidade", kind: "range", min: 0.6, max: 2.6, step: 0.05, default: 1.8 },
        { key: "spread", label: "Alcance do fluxo", kind: "range", min: 0.6, max: 3, step: 0.05, default: 1.5 },
        { key: "fog", label: "Névoa", kind: "range", min: 0, max: 0.6, step: 0.02, default: 0.2 },
        { key: "dust", label: "Poeira", kind: "range", min: 0, max: 3, step: 0.1, default: 1.6 },
        { key: "streaks", label: "Fios", kind: "range", min: 0, max: 2, step: 0.1, default: 1 },
      ],
    },
    {
      title: "Ponteiro",
      controls: [{ key: "mouseInteraction", label: "Brilho no cursor", kind: "toggle", default: true }],
    },
  ],
  props: [
    { name: "color", type: "string", default: '"#5b6cff"', description: "Cor do feixe; a paleta inteira da luz e dos pontos sai dela." },
    { name: "theme", type: '"dark" | "light" | "auto"', default: '"auto"', description: "No escuro o planeta é preto e a luz brilha; no claro o planeta é branco e a luz vira tinta. \"auto\" segue a classe .dark." },
    { name: "planetSize", type: "number", default: "0.9", description: "Raio do planeta em relação à largura (1 = largura inteira)." },
    { name: "horizon", type: "number", default: "0.62", description: "Altura do topo do planeta, de 0 (topo) a 1 (base)." },
    { name: "dotGap", type: "number", default: "7", description: "Distância entre os pontos da superfície, em px." },
    { name: "intensity", type: "number", default: "1.8", description: "Brilho da luz." },
    { name: "spread", type: "number", default: "1.5", description: "Alcance do fluxo pela curva do planeta." },
    { name: "fog", type: "number", default: "0.2", description: "Névoa ao redor do feixe." },
    { name: "dust", type: "number", default: "1.6", description: "Poeira que desce junto com o feixe." },
    { name: "streaks", type: "number", default: "1", description: "Fios finos de luz acompanhando o fluxo." },
    { name: "mouseInteraction", type: "boolean", default: "true", description: "Brilho extra onde o cursor passa; o feixe continua fixo no centro." },
    { name: "intro", type: "boolean", default: "true", description: "Roda a queda do feixe ao aparecer." },
    { name: "height", type: "number | string", default: '"100%"', description: "Altura do componente. Sem valor, preenche o pai (mínimo de 320px)." },
    { name: "maxDpr", type: "number", default: "1.5", description: "Limite de densidade de pixels, para poupar GPU em telas retina." },
    { name: "children", type: "ReactNode", default: "—", description: "Conteúdo desenhado por cima do fundo." },
  ],
};
