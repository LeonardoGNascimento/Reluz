import type { ComponentMeta } from "@/lib/meta";

export const logoOrbitMeta: ComponentMeta = {
  slug: "logo-orbit",
  name: "Órbita de logos",
  exportName: "LogoOrbit",
  category: "Logos",
  description:
    "Logos girando em anéis inclinados em volta de um título, passando por cima e por baixo do texto. No hover os anéis freiam e o logo cresce e mostra o nome.",
  preview: "center",
  usage: {
    children: '<h2>As ferramentas por trás do Reluz</h2>',
  },
  notes: [
    "Cada logo é um botão com aria-label do nome; o rótulo também aparece com foco de teclado. Com movimento reduzido os anéis ficam parados.",
    "Os logos chegam por prop: rings = [{ logos: [{ name, icon, color? }], radius, lap }]. icon é qualquer ReactNode (um svg com currentColor); color só aparece no hover.",
    "Logos na frente ficam maiores e opacos, os de trás menores e esmaecidos, atrás do título. A animação pausa fora da tela e com a aba oculta.",
  ],
  presets: [
    { name: "Padrão", values: { eyebrow: "A pilha", title: "As ferramentas por trás do Reluz", speed: 1, tilt: 0.42, paused: false } },
    { name: "Rápido", values: { eyebrow: "A pilha", title: "As ferramentas por trás do Reluz", speed: 2.5, tilt: 0.42, paused: false } },
    { name: "Achatado", values: { eyebrow: "A pilha", title: "As ferramentas por trás do Reluz", speed: 1, tilt: 0.2, paused: false } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "eyebrow", label: "Linha de cima", kind: "text", default: "A pilha" },
        { key: "title", label: "Título", kind: "text", default: "As ferramentas por trás do Reluz" },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "speed", label: "Velocidade", kind: "range", min: 0.2, max: 4, step: 0.1, default: 1 },
        { key: "tilt", label: "Inclinação", kind: "range", min: 0.1, max: 0.9, step: 0.01, default: 0.42 },
        { key: "paused", label: "Pausado", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "rings", type: "{ logos: { name: string; icon: ReactNode; color?: string }[]; radius: number; lap: number }[]", default: "—", description: "Cada anel: os logos, o diâmetro como fração da largura e os segundos por volta (negativo gira ao contrário)." },
    { name: "tilt", type: "number", default: "0.42", description: "Quanto o anel deita: o raio vertical é esta fração do horizontal." },
    { name: "paused", type: "boolean", default: "false", description: "Congela os anéis num quadro." },
    { name: "children", type: "ReactNode", default: "—", description: "O que os logos circulam, centralizado no meio." },
    { name: "className", type: "string", default: "—", description: "Classe do contêiner (padrão: largura min(600px, 100%), proporção 16/10)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
  ],
};
