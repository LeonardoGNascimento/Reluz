import type { ComponentMeta } from "@/lib/meta";

export const electroWaveMeta: ComponentMeta = {
  slug: "electro-wave",
  name: "Onda elétrica",
  exportName: "ElectroWave",
  category: "Texto",
  description:
    "Uma palavra ligada numa rede de fios: pulsos chegam nos contatos da pílula, a carga contorna a borda e cada letra pula e acende quando a onda passa.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "O ponteiro sobre a pílula acelera a corrente; o clique dispara todos os fios na hora e chama onClick. Pausa fora da tela.",
    "Com movimento reduzido os fios aparecem desenhados e parados, sem pulsos nem letras saltando.",
    "O fundo do componente é transparente e as cores de fio, pílula e texto acompanham o tema claro ou escuro do site; só a cor dos pulsos vem da prop.",
  ],
  presets: [
    { name: "Azul", values: { label: "electro wave", color: "#2b8cff", speed: 1 } },
    { name: "Âmbar", values: { label: "electro wave", color: "#f59e0b", speed: 1 } },
    { name: "Verde", values: { label: "electro wave", color: "#22c55e", speed: 1 } },
    { name: "Rápido", values: { label: "electro wave", color: "#e2572b", speed: 2 } },
  ],
  groups: [
    { title: "Conteúdo", controls: [{ key: "label", label: "Texto", kind: "text", default: "electro wave" }] },
    {
      title: "Aparência",
      controls: [
        { key: "color", label: "Cor dos pulsos", kind: "color", default: "#2b8cff" },
        { key: "speed", label: "Velocidade", kind: "range", min: 0, max: 3, step: 0.05, default: 1 },
      ],
    },
  ],
  props: [
    { name: "label", type: "string", default: '"electro wave"', description: "A palavra no meio; cada letra acende quando a carga passa." },
    { name: "color", type: "string", default: '"#2b8cff"', description: "Cor dos pulsos nos fios e do clarão nos contatos." },
    { name: "speed", type: "number", default: "1", description: "Velocidade da corrente. 0 congela os pulsos." },
    { name: "onClick", type: "() => void", default: "—", description: "O clique na pílula, que também dispara todos os fios." },
    { name: "className", type: "string", default: "—", description: "Classe do contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
  ],
};
