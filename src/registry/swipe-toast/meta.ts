import type { ComponentMeta } from "@/lib/meta";

export const swipeToastMeta: ComponentMeta = {
  slug: "swipe-toast",
  name: "Aviso deslizante",
  exportName: "SwipeToast",
  category: "Micro-interações",
  description:
    "Aviso que sobe do canto, queima uma linha até se fechar sozinho e sai com um arraste para baixo, com mola quando o gesto é abandonado.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "O arraste é vertical e só para baixo; para cima o card resiste e volta com mola. Soltar além de swipeDistance, ou num toque rápido, dispensa; antes disso ele volta.",
    "Por padrão fica fixo no canto inferior direito da viewport; com inline ele ocupa o fluxo do pai e recolhe o espaço ao sair. A prévia empilha vários avisos num palco só para mostrar o movimento.",
    "Acessibilidade: role=status com aria-live, foco visível, Escape fecha com o card em foco ou sob o ponteiro. Com movimento reduzido a troca é só um fade.",
  ],
  presets: [],
  groups: [
    {
      title: "Cores",
      controls: [
        { key: "background", label: "Fundo", kind: "color", default: "#27272a" },
        { key: "color", label: "Texto", kind: "color", default: "#f5f5f5" },
        { key: "fuseColor", label: "Pavio", kind: "color", default: "#f4f1ea" },
      ],
    },
    {
      title: "Forma",
      controls: [
        { key: "width", label: "Largura", kind: "range", min: 240, max: 480, step: 2, default: 356 },
        { key: "radius", label: "Raio", kind: "range", min: 0, max: 28, step: 1, default: 12 },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "slideMs", label: "Deslizar (ms)", kind: "range", min: 100, max: 1200, step: 20, default: 400 },
        { key: "settleBounce", label: "Quique de acomodação", kind: "range", min: 0, max: 0.6, step: 0.05, default: 0.2 },
        { key: "swipeDistance", label: "Distância do deslize", kind: "range", min: 10, max: 120, step: 2, default: 40 },
      ],
    },
    {
      title: "Tempo",
      controls: [
        { key: "duration", label: "Duração (ms)", kind: "range", min: 0, max: 10000, step: 100, default: 4000 },
        {
          key: "fuse",
          label: "Pavio",
          kind: "select",
          default: "bottom",
          options: [
            { value: "bottom", label: "bottom" },
            { value: "top", label: "top" },
            { value: "none", label: "none" },
          ],
        },
        { key: "pauseOnHover", label: "Pausar ao passar o mouse", kind: "toggle", default: true },
        { key: "closeButton", label: "Botão de fechar", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "title", type: "ReactNode", default: '"Arquivo arquivado"', description: "A primeira linha." },
    { name: "description", type: "ReactNode", default: '""', description: "A segunda linha, mais discreta. Vazio a oculta." },
    { name: "icon", type: "ReactNode", default: "undefined", description: "Um ícone de 18px antes do texto." },
    { name: "actionLabel", type: "ReactNode", default: '""', description: "O botão invertido. Vazio o oculta." },
    { name: "onAction", type: "() => void", default: "—", description: "Chamado quando a ação é pressionada, antes de fechar." },
    { name: "open", type: "boolean", default: "true", description: "Mude para false para fechar de fora. True de novo reabre." },
    {
      name: "onClose",
      type: "(reason) => void",
      default: "—",
      description:
        "Chamado depois da saída e de o espaço inline recolher. O motivo é timeout, swipe, action, close, escape ou programmatic.",
    },
    { name: "background", type: "string", default: '"#27272a"', description: "A superfície do card e o texto da ação." },
    { name: "color", type: "string", default: '"#f5f5f5"', description: "Tinta: título, descrição a 66% e o preenchimento da ação." },
    { name: "fuseColor", type: "string", default: '"#f4f1ea"', description: "A linha em chamas." },
    { name: "width", type: "number", default: "356", description: "Largura do card em px, limitada ao pai quando inline." },
    { name: "radius", type: "number", default: "12", description: "Raio dos cantos em px." },
    { name: "slideMs", type: "number", default: "400", description: "Quanto tempo a subida e a queda levam." },
    { name: "settleBounce", type: "number", default: "0.2", description: "Ultrapassagem do retorno após um deslize abandonado. 0 para seco." },
    { name: "swipeDistance", type: "number", default: "40", description: "Quanto um arraste lento precisa descer para a soltura dispensar. Um toque rápido sempre dispensa." },
    { name: "duration", type: "number", default: "4000", description: "Milissegundos até se fechar sozinho. Alterá-lo rearma o pavio. 0 o mantém até ser dispensado." },
    { name: "fuse", type: '"bottom" | "top" | "none"', default: '"bottom"', description: "Ao longo de qual borda a linha queima. none mantém o timer, mas não mostra nada." },
    { name: "pauseOnHover", type: "boolean", default: "true", description: "O hover congela a linha e o timer." },
    { name: "closeButton", type: "boolean", default: "false", description: "Adiciona uma cruz no fim da linha." },
    { name: "inline", type: "boolean", default: "false", description: "No fluxo dentro do pai, em vez de fixo no canto inferior direito da viewport." },
    { name: "dismissible", type: "boolean", default: "true", description: "Desligado remove o deslize e o Escape." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner (mesclado depois das variáveis internas)." },
  ],
};
