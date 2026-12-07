import type { ComponentMeta } from "@/lib/meta";

export const metalSegmentedMeta: ComponentMeta = {
  slug: "metal-segmented",
  name: "Segmentos de Metal",
  exportName: "MetalSegmented",
  category: "Controles",
  description:
    "Seletor em segmentos com o marcador em metal líquido: ele estica, afina e solta uma gotinha que volta a ser engolida. O metal é desenhado em WebGL, sem dependências.",
  preview: "center",
  usage: {},
  notes: [
    "É um radiogroup de verdade: setas, Home e End trocam a opção, só a opção marcada entra na ordem do Tab e o foco aparece como anel.",
    "Funciona em <form> (passe `name`) e como controlado (`value` + `onValueChange`) ou não controlado (`defaultValue`). Sem WebGL, cai num marcador de gradiente em CSS.",
    "O laço de animação para quando o marcador assenta ou o componente sai da tela. Com movimento reduzido o marcador troca sem esticar.",
  ],
  presets: [
    { name: "Padrão", values: { size: 46, goo: 1 } },
    { name: "Gelatina", values: { size: 52, goo: 1.5 } },
    { name: "Firme", values: { size: 40, goo: 0 } },
  ],
  groups: [
    {
      title: "Forma",
      controls: [
        { key: "size", label: "Altura", kind: "range", min: 34, max: 64, step: 1, default: 46 },
        { key: "goo", label: "Quanto estica", kind: "range", min: 0, max: 1.5, step: 0.05, default: 1 },
      ],
    },
  ],
  props: [
    { name: "options", type: "(string | { value, label, icon })[]", default: '["Mensal", "Anual", "Vitalício"]', description: "As opções; com ícone, se quiser." },
    { name: "value", type: "string", default: "—", description: "Opção selecionada (modo controlado)." },
    { name: "defaultValue", type: "string", default: "segunda opção", description: "Opção inicial no modo não controlado." },
    { name: "onValueChange", type: "(value: string) => void", default: "—", description: "Chamado ao trocar de opção." },
    { name: "size", type: "number", default: "46", description: "Altura total em px; fonte e espaçamento acompanham." },
    { name: "goo", type: "number", default: "1", description: "Quanto o marcador estica e solta a gotinha (0 a 1,5). 0 desliga o esticamento." },
    { name: "label", type: "string", default: "—", description: "Rótulo acessível do grupo (aria-label)." },
    { name: "name", type: "string", default: "—", description: "Nome do campo para enviar o valor num <form>." },
    { name: "disabled", type: "boolean", default: "false", description: "Desativa o controle." },
    { name: "className", type: "string", default: "—", description: "Classes do container." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do container." },
  ],
};
