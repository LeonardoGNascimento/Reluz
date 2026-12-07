import type { ComponentMeta } from "@/lib/meta";

export const memoBuddyMeta: ComponentMeta = {
  slug: "memo-buddy",
  name: "Mascote de memo",
  exportName: "MemoBuddy",
  category: "IA",
  description:
    "Uma nota de voz virando memo de texto, com um caderninho de capa dura como mascote: a fita marcadora balança no ritmo do áudio, ele pensa, abre a capa, as barras do áudio viram as linhas da página e a ação vira um carimbo no canto.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "A sequência dura cerca de 12 s e se repete: ouve, pensa, abre, escreve, carimba e fecha. loop={false} roda uma vez e deixa o quadro final. Pausa fora da tela.",
    "Desenho de linha em SVG, só com tokens --reluz-* (com fallback). A fita, o ponto de gravação e o carimbo usam o accent; troque pela prop accent. O tamanho acompanha a largura do contêiner (até 480 px).",
    "Com movimento reduzido, mostra direto o quadro final, parado. O conjunto expõe role=\"img\" com o texto da nota.",
  ],
  presets: [],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "speaker", label: "Quem falou", kind: "text", default: "Você" },
        { key: "duration", label: "Duração", kind: "text", default: "2:34" },
        { key: "label", label: "Rótulo da página", kind: "text", default: "Memo do dia" },
        { key: "action", label: "Carimbo", kind: "text", default: "Nota" },
        { key: "title", label: "Título", kind: "text", default: "Plano do offsite em Lisboa" },
      ],
    },
    {
      title: "Movimento",
      controls: [{ key: "loop", label: "Repetir em loop", kind: "toggle", default: true }],
    },
  ],
  props: [
    { name: "speaker", type: "string", default: '"Você"', description: "Quem falou, na nota de voz." },
    { name: "duration", type: "string", default: '"2:34"', description: "Duração da nota de voz." },
    { name: "label", type: "string", default: '"Memo do dia"', description: "Rótulo pequeno no topo da página do memo." },
    { name: "action", type: "string", default: '"Nota"', description: "Texto do carimbo no canto da página." },
    { name: "title", type: "string", default: '"Plano do offsite em Lisboa"', description: "Título do memo." },
    { name: "loop", type: "boolean", default: "true", description: "Repete a sequência. Com false, roda uma vez e fica no quadro final." },
    { name: "accent", type: "string", default: '"var(--reluz-accent, currentColor)"', description: "Cor de destaque: fita marcadora, ponto de gravação e carimbo." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner." },
  ],
};
