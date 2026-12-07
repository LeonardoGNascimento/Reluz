import type { ComponentMeta } from "@/lib/meta";

export const orbitingButtonMeta: ComponentMeta = {
  slug: "orbiting-button",
  name: "Botão orbitante",
  exportName: "OrbitingButton",
  category: "Botões",
  description:
    "Pílula escura com um orbe de vidro girando por dentro, com tinta colorida, poeira brilhante e uma flor que respira. No rótulo, a luz entra, para e varre o texto até o fim.",
  preview: "center",
  replay: true,
  usage: { className: "" },
  notes: [
    "O orbe é WebGL puro: pausa fora da tela e, sem WebGL, sobra um degradê estático no lugar. Com movimento reduzido tudo congela num quadro.",
    "A geometria inteira é proporcional à altura (`size`). O rótulo usa a fonte herdada do pai: defina `font-family` no contêiner para trocar a letra.",
    "Use `time` para fixar um instante (pôster ou captura); ele ignora `speed` e o relógio.",
  ],
  presets: [
    { name: "Padrão", values: { label: "Orbitando...", size: 67, speed: 1 } },
    { name: "Pensando", values: { label: "Pensando...", size: 67, speed: 1.4 } },
    { name: "Compacto", values: { label: "Gerando", size: 48, speed: 1 } },
  ],
  groups: [
    { title: "Texto", controls: [{ key: "label", label: "Texto", kind: "text", default: "Orbitando..." }] },
    {
      title: "Tamanho e ritmo",
      controls: [
        { key: "size", label: "Altura", kind: "range", min: 40, max: 120, step: 1, default: 67 },
        { key: "speed", label: "Velocidade", kind: "range", min: 0.2, max: 3, step: 0.05, default: 1 },
      ],
    },
  ],
  props: [
    { name: "label", type: "string", default: '"Orbitando..."', description: "O texto da pílula, com a luz que entra e varre." },
    { name: "size", type: "number", default: "67", description: "Altura da pílula em px; orbe e texto escalam junto." },
    { name: "speed", type: "number", default: "1", description: "Multiplica a velocidade do orbe e da luz." },
    { name: "time", type: "number", default: "—", description: "Congela tudo nesse instante (s), para pôster ou captura." },
    { name: "...button", type: "ButtonHTMLAttributes", default: "—", description: "Os atributos do <button>: onClick, disabled, aria-*, className, style." },
  ],
};
