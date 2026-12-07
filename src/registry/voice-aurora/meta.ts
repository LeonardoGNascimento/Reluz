import type { ComponentMeta } from "@/lib/meta";

export const voiceAuroraMeta: ComponentMeta = {
  slug: "voice-aurora",
  name: "Aurora de voz",
  exportName: "VoiceAurora",
  category: "IA",
  description:
    "Cartão de assistente de voz: a frase aparece palavra a palavra enquanto o pé do cartão acende numa aurora de colunas de luz. Acompanha a pílula de gravação e o campo de pergunta, com a mesma luz.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "Passe level (0 a 1) com o volume real, por exemplo de um AnalyserNode; sem ele a aurora simula um nível plausível.",
    "VoiceRecorder e VoiceAsk vêm no mesmo arquivo e usam o mesmo desenho de luz. A prévia mostra os três juntos.",
    "Com movimento reduzido a frase aparece inteira e a aurora vira um quadro estático. Pausa fora da tela.",
  ],
  presets: [
    { name: "Em loop", values: { autoPlay: true } },
    { name: "Ao tocar no microfone", values: { autoPlay: false } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "phrase", label: "Frase", kind: "text", default: "Põe um timer de dez minutos e me lembra de regar as plantas" },
        { key: "placeholder", label: "Texto de espera", kind: "text", default: "Como posso te ajudar?" },
        { key: "agent", label: "Agente", kind: "text", default: "Agente (auto)" },
      ],
    },
    {
      title: "Cena",
      controls: [{ key: "autoPlay", label: "Repetir sozinho", kind: "toggle", default: true }],
    },
  ],
  props: [
    { name: "phrase", type: "string", default: '"Põe um timer de dez minutos e me lembra de regar as plantas"', description: "A frase que aparece palavra a palavra." },
    { name: "placeholder", type: "string", default: '"Como posso te ajudar?"', description: "Texto de espera, mostrado antes da frase." },
    { name: "agent", type: "string", default: '"Agente (auto)"', description: "Rótulo do seletor de agente." },
    { name: "autoPlay", type: "boolean", default: "true", description: "Repete a cena sozinho; sem isso, roda ao tocar no microfone." },
    { name: "level", type: "number", default: "—", description: "Nível de voz real (0 a 1). Quando vem, manda na aurora." },
    { name: "onMic / onClose / onAgent", type: "() => void", default: "—", description: "Os botões do pé do cartão." },
    { name: "VoiceRecorder, VoiceAsk", type: "componentes", default: "—", description: "A pílula de gravação com relógio e o campo de pergunta, com a mesma aurora." },
  ],
};
