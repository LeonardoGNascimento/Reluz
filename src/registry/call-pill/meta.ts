import type { ComponentMeta } from "@/lib/meta";

export const callPillMeta: ComponentMeta = {
  slug: "call-pill",
  name: "Pílula de chamada",
  exportName: "CallPill",
  category: "Chat",
  description:
    "Uma chamada numa pílula: tocando, atende ou recusa; em chamada, conta o tempo e mostra a voz do outro lado; desligada, mostra a duração e recolhe.",
  preview: "center",
  replay: true,
  usage: { className: "" },
  notes: [
    "Sem a prop phase a pílula guarda o próprio estado e, depois de recolher, volta a tocar. Para controlar de fora, passe phase e troque o valor nos callbacks.",
    "Os botões têm aria-label (Recusar, Atender, Silenciar, Desligar) e foco visível. A barra de voz é decorativa e o tempo corrido fica no texto.",
    "Herda a cor do texto (currentColor); verde e vermelho são fixos. Com movimento reduzido, não há pulso nem barras animadas.",
  ],
  presets: [],
  groups: [
    {
      title: "Quem liga",
      controls: [
        { key: "name", label: "Nome", kind: "text", default: "Marina Costa" },
        { key: "subtitle", label: "Linha de baixo", kind: "text", default: "celular" },
      ],
    },
    {
      title: "Tempo",
      controls: [{ key: "endedFor", label: "Encerrada na tela (ms)", kind: "range", min: 600, max: 4000, step: 100, default: 1800 }],
    },
  ],
  props: [
    { name: "name", type: "string", default: "—", description: "Quem liga." },
    { name: "subtitle", type: "string", default: '"celular"', description: "Linha de baixo enquanto toca." },
    { name: "avatar", type: "string | ReactNode", default: "—", description: "Foto (URL) ou um nó. Sem nada, as iniciais." },
    { name: "phase", type: '"ringing" | "active" | "ended"', default: "—", description: "Controle de fora. Sem ele, a pílula guarda o próprio estado." },
    { name: "onAccept / onDecline", type: "() => void", default: "—", description: "Atender e recusar. Com phase, onDecline também vem do botão de desligar." },
    { name: "onEnd", type: "(segundos: number) => void", default: "—", description: 'Depois de mostrar "encerrada", com a duração.' },
    { name: "endedFor", type: "number", default: "1800", description: 'Quanto tempo "encerrada" fica na tela, em ms.' },
    { name: "className", type: "string", default: "—", description: "Classes extras na pílula." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra na pílula." },
  ],
};
