import type { ComponentMeta } from "@/lib/meta";

export const prismButtonMeta: ComponentMeta = {
  slug: "prism-button",
  name: "Botão prisma",
  exportName: "PrismButton",
  category: "Botões",
  description:
    "Pílula escura com um + e o rótulo: no hover ela cresce e se enche de uma fita de luz que ondula, branco quente de um lado, ciano do outro e fios de arco-íris no meio, com o brilho vazando pelas bordas.",
  preview: "fill",
  usage: { className: "" },
  notes: [
    "A fita é desenhada num shader (WebGL) com resolução limitada a 2x e só renderiza enquanto o botão está aceso; sem WebGL, ele continua sendo a pílula escura e o hover só cresce.",
    "Toda a geometria é proporcional à altura (`size`). A fita ondula a 1 Hz; use `time` para congelar o instante e `since` para congelar a transição de hover (pôster ou captura).",
    "Abre no hover, no foco de teclado (Tab) e ao tocar. Com movimento reduzido, o estado muda direto, sem a escala animada, e a fita fica parada.",
  ],
  presets: [
    { name: "Novo item", values: { label: "Novo item", size: 64, icon: true } },
    { name: "Grande", values: { label: "Criar projeto", size: 96, icon: true } },
    { name: "Só texto", values: { label: "Continuar", size: 64, icon: false } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "label", label: "Texto", kind: "text", default: "Novo item" },
        { key: "icon", label: "Ícone de mais", kind: "toggle", default: true },
      ],
    },
    {
      title: "Tamanho",
      controls: [{ key: "size", label: "Altura", kind: "range", min: 40, max: 120, step: 1, default: 64 }],
    },
  ],
  props: [
    { name: "label", type: "string", default: '"Novo item"', description: "O texto da pílula." },
    { name: "size", type: "number", default: "56", description: "Altura da pílula em px; no hover ela cresce 11%." },
    { name: "icon", type: "boolean", default: "true", description: "Mostra o + à esquerda do texto." },
    { name: "hovered", type: "boolean", default: "—", description: "Força o estado de hover (controlado)." },
    { name: "time", type: "number", default: "—", description: "Congela a fita nesse instante, em segundos." },
    { name: "since", type: "number", default: "—", description: "Congela a transição de hover nesse instante, em ms desde o início; implica hover." },
    { name: "...button", type: "ButtonHTMLAttributes", default: "—", description: "Os atributos do <button>: onClick, disabled, aria-*, className, style." },
  ],
};
