import type { ComponentMeta } from "@/lib/meta";

export const voiceOrbMeta: ComponentMeta = {
  slug: "voice-orb",
  name: "Orbe de voz",
  exportName: "VoiceOrb",
  category: "IA",
  description:
    "Esfera de pontos em 3D que indica o estado de um assistente de voz: respira em repouso, reage ao áudio ao ouvir, vira anéis ao pensar e emite ondas ao falar.",
  preview: "center",
  usage: { className: "text-neutral-900 dark:text-neutral-100" },
  notes: [
    "Passe level (0–1) com o volume real do microfone ou da voz; sem ele, o orbe simula um nível plausível.",
    "A cor padrão é a do texto (currentColor), então acompanha o tema. Pausa fora da tela e vira um quadro estático com movimento reduzido.",
    "Expõe role=\"img\" com o estado em português no aria-label.",
  ],
  presets: [
    { name: "Repouso", values: { state: "idle" } },
    { name: "Ouvindo", values: { state: "listening" } },
    { name: "Pensando", values: { state: "thinking" } },
    { name: "Falando", values: { state: "speaking" } },
  ],
  groups: [
    {
      title: "Estado",
      controls: [
        {
          key: "state",
          label: "Estado",
          kind: "select",
          default: "listening",
          options: [
            { value: "idle", label: "Repouso" },
            { value: "listening", label: "Ouvindo" },
            { value: "thinking", label: "Pensando" },
            { value: "speaking", label: "Falando" },
          ],
        },
      ],
    },
    {
      title: "Aparência",
      controls: [
        { key: "color", label: "Cor", kind: "color", default: "#74747a" },
        { key: "size", label: "Tamanho", kind: "range", min: 120, max: 360, step: 10, default: 240 },
        { key: "density", label: "Pontos", kind: "range", min: 200, max: 1800, step: 50, default: 900 },
      ],
    },
    {
      title: "Movimento",
      controls: [{ key: "speed", label: "Velocidade", kind: "range", min: 0, max: 3, step: 0.1, default: 1 }],
    },
  ],
  props: [
    { name: "state", type: '"idle" | "listening" | "thinking" | "speaking"', default: '"idle"', description: "Estado do assistente. A troca é interpolada, sem saltos." },
    { name: "level", type: "number", default: "—", description: "Nível de áudio de 0 a 1. Sem ele, um nível plausível é simulado." },
    { name: "color", type: "string", default: '"currentColor"', description: "Cor dos pontos. Qualquer cor CSS; currentColor herda a cor do texto." },
    { name: "size", type: "number", default: "220", description: "Lado do orbe em pixels (limitado à largura do contêiner)." },
    { name: "density", type: "number", default: "900", description: "Quantidade de pontos na esfera." },
    { name: "speed", type: "number", default: "1", description: "Multiplicador da velocidade do movimento. 0 congela." },
    { name: "maxDpr", type: "number", default: "2", description: "Limite de densidade de pixels do canvas." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner." },
  ],
};
