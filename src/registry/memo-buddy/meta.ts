import type { ComponentMeta } from "@/lib/meta";

export const memoBuddyMeta: ComponentMeta = {
  slug: "memo-buddy",
  name: "Mascote de memo",
  exportName: "MemoBuddy",
  category: "IA",
  description:
    "Nota de voz virando texto ao vivo: o mascote de vidro ouve, os olhos acompanham a conversa, um fio pontilhado se desenha e o memo pousa e se escreve linha a linha.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "A sequência dura cerca de 12 s e se repete; loop={false} roda uma vez e deixa o quadro final. Pausa fora da tela.",
    "Os cards têm superfície clara própria, então funcionam nos dois temas. O tamanho acompanha a largura do contêiner (até 482 px).",
    "Com movimento reduzido, mostra direto o quadro final, sem animação. O conjunto expõe role=\"img\" com o texto da nota.",
  ],
  presets: [],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "speaker", label: "Quem falou", kind: "text", default: "Você" },
        { key: "duration", label: "Duração", kind: "text", default: "2:34" },
        { key: "label", label: "Rótulo do card", kind: "text", default: "Memo do dia" },
        { key: "action", label: "Botão", kind: "text", default: "Nota" },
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
    { name: "label", type: "string", default: '"Memo do dia"', description: "Rótulo pequeno do card do memo." },
    { name: "action", type: "string", default: '"Nota"', description: "Texto do botão azul do card." },
    { name: "title", type: "string", default: '"Plano do offsite em Lisboa"', description: "Título do memo." },
    { name: "loop", type: "boolean", default: "true", description: "Repete a sequência. Com false, roda uma vez e fica no quadro final." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner." },
  ],
};
