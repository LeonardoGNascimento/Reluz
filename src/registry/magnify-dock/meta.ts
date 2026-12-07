import type { ComponentMeta } from "@/lib/meta";

export const magnifyDockMeta: ComponentMeta = {
  slug: "magnify-dock",
  name: "Dock com lupa",
  exportName: "MagnifyDock",
  category: "Navegação",
  description:
    "Barra de atalhos em que os ícones crescem conforme o cursor se aproxima: o mais próximo fica maior, os vizinhos acompanham e o dock se alarga com eles. Cada ícone mostra uma dica com o nome.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "O tamanho de cada ícone é uma reta entre o centro (ampliação máxima) e o raio de influência (tamanho base), seguida por uma mola. Só o fundo cresce; o glifo mantém o tamanho.",
    "Cada item é um link (com href) ou um botão. Com Tab, o ícone focado também se amplia e mostra a dica. Com movimento reduzido e em toque não há ampliação.",
    "Em telas estreitas o dock inteiro encolhe para caber no espaço do pai. O glifo é qualquer ReactNode; o fundo é um valor CSS de background.",
  ],
  presets: [
    { name: "Padrão", values: { magnification: 1.83, distance: 150, size: 48 } },
    { name: "Suave", values: { magnification: 1.4, distance: 120, size: 48 } },
    { name: "Lupa forte", values: { magnification: 2.4, distance: 220, size: 44 } },
  ],
  groups: [
    {
      title: "Ampliação",
      controls: [
        { key: "magnification", label: "Ampliação", kind: "range", min: 1, max: 3, step: 0.01, default: 1.83 },
        { key: "distance", label: "Raio de influência", kind: "range", min: 60, max: 300, step: 5, default: 150 },
        { key: "size", label: "Tamanho base", kind: "range", min: 32, max: 72, step: 1, default: 48 },
      ],
    },
    {
      title: "Detalhes",
      controls: [
        { key: "showLabels", label: "Dicas com o nome", kind: "toggle", default: true },
        { key: "showIndicators", label: "Ponto indicador", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "items", type: "{ icon: ReactNode; label: string; href?: string; onClick?: () => void; background?: string; active?: boolean }[]", default: "9 apps fictícios", description: "Atalhos do dock. icon é o glifo, label vira dica e aria-label, background é o fundo do quadrado." },
    { name: "magnification", type: "number", default: "1.83", description: "Tamanho máximo do ícone sob o cursor, em múltiplos do tamanho base." },
    { name: "distance", type: "number", default: "150", description: "Raio de influência do cursor em px; além dele o ícone fica no tamanho base." },
    { name: "size", type: "number", default: "48", description: "Lado do ícone em repouso, em px." },
    { name: "showLabels", type: "boolean", default: "true", description: "Mostra a dica com o nome ao passar o mouse ou focar." },
    { name: "showIndicators", type: "boolean", default: "true", description: "Mostra o ponto embaixo dos ícones (cada item pode sobrescrever com active)." },
    { name: "ariaLabel", type: "string", default: '"Dock"', description: "Nome da barra de navegação para leitores de tela." },
    { name: "className", type: "string", default: "—", description: "Classes extras no dock." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no dock." },
  ],
};
