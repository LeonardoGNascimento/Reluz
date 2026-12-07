import type { ComponentMeta } from "@/lib/meta";

export const scrollExpandMeta: ComponentMeta = {
  slug: "scroll-expand",
  name: "Quadro que Expande",
  exportName: "ScrollExpand",
  category: "Seções",
  description:
    "Um quadro de mídia com cantos arredondados que cresce até ocupar o palco inteiro conforme você rola. O título se afasta e o conteúdo entra por cima quando o quadro termina de abrir.",
  preview: "fill",
  usage: {
    className: "h-[520px] w-full",
    children: `<h2>Cada pixel, em todo lugar</h2>
<p>O quadro se abre conforme você rola.</p>`,
  },
  notes: [
    "Role dentro do quadro: por padrão o componente tem rolagem própria e precisa de altura definida (className com h-*). Com useWindowScroll ele acompanha a rolagem da página e o palco passa a ter a altura da janela.",
    "Respeita prefers-reduced-motion: sem suavização, o quadro acompanha a rolagem exatamente. O container recebe foco por teclado e rola com as setas e o Page Down.",
    "Passe a mídia por src (imagem ou vídeo mudo em loop) e o conteúdo final por children. Com enabled={false} o quadro já aparece aberto.",
  ],
  presets: [
    { name: "Padrão", values: { startWidth: 42, startHeight: 58, startRadius: 24, endRadius: 0, mediaZoom: 1.35, scrollDistance: 1.2, holdDistance: 0.35, smoothing: 0.1, overlayScrim: 0.45 } },
    { name: "Janela estreita", values: { startWidth: 24, startHeight: 70, startRadius: 999, endRadius: 0, mediaZoom: 1.6, scrollDistance: 1.6, holdDistance: 0.35, smoothing: 0.14, overlayScrim: 0.5 } },
    { name: "Selo", values: { startWidth: 30, startHeight: 30, startRadius: 36, endRadius: 0, mediaZoom: 1.2, scrollDistance: 1, holdDistance: 0.2, smoothing: 0.08, overlayScrim: 0.4 } },
    { name: "Seco", values: { startWidth: 50, startHeight: 50, startRadius: 12, endRadius: 12, mediaZoom: 1, scrollDistance: 0.8, holdDistance: 0.2, smoothing: 0, overlayScrim: 0.3 } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "title", label: "Título", kind: "text", default: "Feito para crescer" },
        { key: "scrollHint", label: "Dica de rolagem", kind: "text", default: "Role dentro do quadro" },
      ],
    },
    {
      title: "Quadro",
      controls: [
        { key: "startWidth", label: "Largura inicial (%)", kind: "range", min: 10, max: 100, step: 1, default: 42 },
        { key: "startHeight", label: "Altura inicial (%)", kind: "range", min: 10, max: 100, step: 1, default: 58 },
        { key: "startRadius", label: "Raio inicial (px)", kind: "range", min: 0, max: 80, step: 1, default: 24 },
        { key: "endRadius", label: "Raio final (px)", kind: "range", min: 0, max: 80, step: 1, default: 0 },
        { key: "mediaZoom", label: "Zoom da mídia", kind: "range", min: 1, max: 2, step: 0.05, default: 1.35 },
      ],
    },
    {
      title: "Rolagem",
      controls: [
        { key: "scrollDistance", label: "Distância de rolagem", kind: "range", min: 0.3, max: 3, step: 0.05, default: 1.2 },
        { key: "holdDistance", label: "Distância parada", kind: "range", min: 0, max: 1.5, step: 0.05, default: 0.35 },
        { key: "smoothing", label: "Suavização (s)", kind: "range", min: 0, max: 0.5, step: 0.01, default: 0.1 },
        { key: "overlayScrim", label: "Véu sobre a mídia", kind: "range", min: 0, max: 1, step: 0.05, default: 0.45 },
        { key: "enabled", label: "Ativo", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "src", type: "string", default: '""', description: "URL da imagem ou do vídeo mostrado dentro do quadro." },
    { name: "mediaType", type: '"image" | "video"', default: '"image"', description: "Se src é uma imagem ou um vídeo mudo, em loop." },
    { name: "poster", type: "string", default: '""', description: "Imagem de capa enquanto o vídeo carrega." },
    { name: "alt", type: "string", default: '""', description: "Texto alternativo da imagem." },
    { name: "title", type: "string", default: '""', description: "Título sobre o quadro, que se afasta e some quando a mídia assume o palco." },
    { name: "scrollHint", type: "string", default: '""', description: "Dica pequena no rodapé, some logo nos primeiros pixels de rolagem." },
    { name: "startWidth", type: "number", default: "42", description: "Largura inicial do quadro, em % do palco." },
    { name: "startHeight", type: "number", default: "58", description: "Altura inicial do quadro, em % do palco." },
    { name: "startRadius", type: "number", default: "24", description: "Raio dos cantos no início, em px." },
    { name: "endRadius", type: "number", default: "0", description: "Raio dos cantos quando o quadro está aberto, em px." },
    { name: "mediaZoom", type: "number", default: "1.35", description: "Zoom inicial da mídia, que assenta em 1 durante a expansão." },
    { name: "scrollDistance", type: "number", default: "1.2", description: "Quanto de rolagem a expansão leva, em alturas do palco." },
    { name: "holdDistance", type: "number", default: "0.35", description: "Rolagem extra com o quadro já aberto, em alturas do palco." },
    { name: "smoothing", type: "number", default: "0.1", description: "Suavização do acompanhamento da rolagem, em segundos. 0 desliga." },
    { name: "overlayScrim", type: "number", default: "0.45", description: "Opacidade máxima do véu escuro sobre a mídia aberta, de 0 a 1." },
    { name: "background", type: "string", default: '"#120f17"', description: "Cor de fundo do palco ao redor do quadro." },
    { name: "useWindowScroll", type: "boolean", default: "false", description: "Acompanha a rolagem da página em vez da rolagem interna." },
    { name: "enabled", type: "boolean", default: "true", description: "Com false o quadro já aparece totalmente aberto." },
    { name: "children", type: "ReactNode", default: "undefined", description: "Conteúdo que entra sobre a mídia quando o quadro termina de abrir." },
  ],
};
