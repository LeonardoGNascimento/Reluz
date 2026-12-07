import type { ComponentMeta } from "@/lib/meta";

export const magnifyDockMeta: ComponentMeta = {
  slug: "magnify-dock",
  name: "Dock com lupa",
  exportName: "MagnifyDock",
  category: "Navegação",
  description:
    "Barra de atalhos em que os ícones crescem conforme o cursor se aproxima: o mais próximo fica maior, os vizinhos acompanham e o dock se alarga com eles. Ícones de linha sobre uma barra discreta, com dica em pílula e o item atual em destaque.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "O tamanho de cada ícone é uma reta entre o centro (ampliação máxima) e o raio de influência (tamanho base), seguida por uma mola. Só o botão cresce; o glifo de linha mantém o tamanho.",
    "Cada item é um link (com href) ou um botão. Com Tab, o ícone focado também se amplia e mostra a dica. Com movimento reduzido e em toque não há ampliação.",
    "Em telas estreitas o dock inteiro encolhe para caber no espaço do pai. O glifo é qualquer ReactNode que use currentColor, então herda cor e tema. Cores vêm dos tokens --reluz-*; o destaque do item ativo usa --dock-accent (ou --reluz-accent).",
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
        { key: "showIndicators", label: "Ponto no item ativo", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "items", type: "{ icon: ReactNode; label: string; href?: string; onClick?: () => void; active?: boolean }[]", default: "8 atalhos genéricos", description: "Atalhos do dock. icon é o glifo de linha, label vira dica e aria-label, active marca o item atual." },
    { name: "magnification", type: "number", default: "1.83", description: "Tamanho máximo do ícone sob o cursor, em múltiplos do tamanho base." },
    { name: "distance", type: "number", default: "150", description: "Raio de influência do cursor em px; além dele o ícone fica no tamanho base." },
    { name: "size", type: "number", default: "48", description: "Lado do ícone em repouso, em px." },
    { name: "showLabels", type: "boolean", default: "true", description: "Mostra a dica com o nome ao passar o mouse ou focar." },
    { name: "showIndicators", type: "boolean", default: "true", description: "Mostra o ponto embaixo do item ativo." },
    { name: "ariaLabel", type: "string", default: '"Dock"', description: "Nome da barra de navegação para leitores de tela." },
    { name: "className", type: "string", default: "—", description: "Classes extras no dock." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no dock." },
  ],
};
