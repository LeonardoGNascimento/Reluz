import type { ComponentMeta } from "@/lib/meta";

export const voiceNoteMeta: ComponentMeta = {
  slug: "voice-note",
  name: "Nota de voz",
  exportName: "VoiceNote",
  category: "Chat",
  description:
    "Uma nota de voz do começo ao fim: grava com a onda correndo, para e vira um áudio que toca com a cor varrendo as barras e se arrasta.",
  preview: "center",
  replay: true,
  usage: { className: "" },
  notes: [
    "Sem a prop microphone a voz é simulada (nada é gravado nem pede permissão). Com ela, grava pelo microfone e toca o áudio gravado; se a permissão for negada, cai na onda simulada.",
    "O botão grava, para, toca e pausa. A onda é um controle deslizante: clique ou arraste para ir a outro ponto; setas do teclado andam 5%.",
    "Herda a cor do texto (currentColor) para o estado de reprodução; só a gravação usa accent. Com movimento reduzido, a pílula abre sem mola e o anel não pulsa.",
  ],
  presets: [
    { name: "Vermelho", values: { accent: "#ff3b30", bars: 38 } },
    { name: "Laranja", values: { accent: "#ff8a1f", bars: 38 } },
    { name: "Verde", values: { accent: "#22c55e", bars: 38 } },
    { name: "Compacta", values: { accent: "#ff3b30", bars: 24 } },
  ],
  groups: [
    {
      title: "Aparência",
      controls: [
        { key: "accent", label: "Cor da gravação", kind: "color", default: "#ff3b30" },
        { key: "bars", label: "Barras", kind: "range", min: 16, max: 64, step: 1, default: 38 },
      ],
    },
    {
      title: "Entrada",
      controls: [{ key: "microphone", label: "Microfone de verdade", kind: "toggle", default: false }],
    },
  ],
  props: [
    { name: "microphone", type: "boolean", default: "false", description: "Usa o microfone de verdade (pede permissão). Sem isso, a onda é simulada." },
    { name: "bars", type: "number", default: "38", description: "Quantas barras na onda." },
    { name: "accent", type: "string", default: '"#ff3b30"', description: "Cor do botão e da onda enquanto grava." },
    { name: "onRecorded", type: "(seconds: number) => void", default: "—", description: "Chamado ao parar, com a duração da gravação em segundos." },
    { name: "className", type: "string", default: "—", description: "Classes extras na pílula (cor do texto, largura máxima)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra na pílula." },
  ],
};
