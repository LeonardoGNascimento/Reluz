import type { ComponentMeta } from "@/lib/meta";

export const threadsMeta: ComponentMeta = {
  slug: "threads",
  name: "Fios",
  exportName: "Threads",
  category: "Fundos",
  description:
    "Fios finos que partem de um feixe, se soltam um a um e ondulam juntos, abrindo-se em leque. Fundo em WebGL com fundo transparente: os fios usam a cor do texto e podem se afastar do cursor.",
  preview: "fill",
  usage: { className: "h-svh w-full text-zinc-900 dark:text-white" },
  replay: true,
  notes: [
    "Por padrão os fios herdam a cor do texto (currentColor), então funcionam em fundo claro e escuro sem configurar nada.",
    "Pausa fora da tela e congela num quadro quando o sistema pede menos movimento. O fundo é transparente: coloque o fundo no contêiner.",
    "Com 200 fios o custo de GPU sobe; reduza lineCount ou maxDpr em telas fracas.",
  ],
  presets: [
    { name: "Feixe", values: { lineCount: 90, amplitude: 1.7, fray: 0.5, angle: 25, parting: 0 } },
    { name: "Denso", values: { lineCount: 160, thickness: 0.5, amplitude: 1.2, fray: 0.7, angle: 15 } },
    { name: "Calmo", values: { lineCount: 60, thickness: 0.9, softness: 0.4, amplitude: 0.8, speed: 0.25, angle: 0 } },
    { name: "Cursor", values: { parting: 0.8, enableMouseInteraction: true } },
  ],
  groups: [
    {
      title: "Fios",
      controls: [
        { key: "lineCount", label: "Quantidade de linhas", kind: "range", min: 10, max: 200, step: 1, default: 90 },
        { key: "thickness", label: "Espessura", kind: "range", min: 0.2, max: 3, step: 0.05, default: 0.6 },
        { key: "softness", label: "Maciez", kind: "range", min: 0, max: 3, step: 0.05, default: 1.3 },
        { key: "distance", label: "Distância", kind: "range", min: 0, max: 1, step: 0.01, default: 0.4 },
        { key: "taper", label: "Afunilamento", kind: "range", min: 0, max: 1, step: 0.01, default: 0.85 },
        { key: "brightness", label: "Brilho", kind: "range", min: 0.25, max: 2, step: 0.05, default: 1.4 },
      ],
    },
    {
      title: "Ondas",
      controls: [
        { key: "amplitude", label: "Amplitude", kind: "range", min: 0, max: 3, step: 0.05, default: 1.7 },
        { key: "waves", label: "Ondas", kind: "range", min: 0.2, max: 3, step: 0.05, default: 1.05 },
        { key: "speed", label: "Velocidade", kind: "range", min: 0, max: 3, step: 0.05, default: 0.6 },
        { key: "split", label: "Dividir", kind: "range", min: 0, max: 1, step: 0.01, default: 0.04 },
        { key: "fray", label: "Desfiar", kind: "range", min: 0, max: 1, step: 0.01, default: 0.5 },
        { key: "angle", label: "Ângulo", kind: "range", min: -90, max: 90, step: 1, default: 25 },
        { key: "seed", label: "Semente", kind: "range", min: 0, max: 20, step: 1, default: 0 },
      ],
    },
    {
      title: "Borda",
      controls: [
        { key: "fade", label: "Esmaecer", kind: "range", min: 0, max: 1, step: 0.01, default: 0 },
        { key: "opacity", label: "Opacidade", kind: "range", min: 0, max: 1, step: 0.01, default: 1 },
      ],
    },
    {
      title: "Cursor",
      controls: [
        { key: "parting", label: "Separação", kind: "range", min: 0, max: 1, step: 0.01, default: 0 },
        { key: "enableMouseInteraction", label: "Interação com o mouse", kind: "toggle", default: false },
      ],
    },
    { title: "Animação", controls: [{ key: "paused", label: "Pausar", kind: "toggle", default: false }] },
  ],
  props: [
    { name: "color", type: "string | [number, number, number]", default: '"currentColor"', description: "Cor dos fios. Qualquer cor CSS ou um array RGB de 0 a 1." },
    { name: "accentColor", type: "string | [number, number, number]", default: "—", description: "Cor para a qual os fios externos se misturam. Omita para uma cor única." },
    { name: "lineCount", type: "number", default: "90", description: "Quantidade de fios, de 1 a 200." },
    { name: "thickness", type: "number", default: "0.6", description: "Largura dos fios, em pixels." },
    { name: "softness", type: "number", default: "1.3", description: "Quanto os fios se suavizam ao se separar. 0 mantém todos nítidos." },
    { name: "amplitude", type: "number", default: "1.7", description: "Altura das ondas." },
    { name: "distance", type: "number", default: "0.4", description: "Espaçamento entre os fios. 0 faz todos partirem de uma única linha." },
    { name: "waves", type: "number", default: "1.05", description: "Quantas ondas percorrem cada fio." },
    { name: "speed", type: "number", default: "0.6", description: "Velocidade da animação. 0 mantém os fios parados." },
    { name: "split", type: "number", default: "0.04", description: "Onde o primeiro fio sai do feixe, de 0 no início a 1 no fim." },
    { name: "fray", type: "number", default: "0.5", description: "Quão gradualmente os outros fios se soltam depois do primeiro." },
    { name: "angle", type: "number", default: "25", description: "Direção dos fios, em graus." },
    { name: "taper", type: "number", default: "0.85", description: "Quanto os fios externos esmaecem, de 0 para todos iguais a 1." },
    { name: "brightness", type: "number", default: "1.4", description: "Brilho dos fios, de 0,25 a 2." },
    { name: "parting", type: "number", default: "0", description: "Quanto os fios se afastam ao redor do cursor, de 0 a 1." },
    { name: "enableMouseInteraction", type: "boolean", default: "false", description: "O cursor conduz as ondas: mover para os lados as desloca e mover para cima e para baixo muda a altura." },
    { name: "fade", type: "number", default: "0", description: "Esmaece as bordas do contêiner, de 0 a 1." },
    { name: "opacity", type: "number", default: "1", description: "Opacidade do efeito inteiro." },
    { name: "seed", type: "number", default: "0", description: "Altera o padrão das ondas." },
    { name: "paused", type: "boolean", default: "false", description: "Congela a animação." },
    { name: "maxDpr", type: "number", default: "1.5", description: "Limite de densidade de pixels, para poupar GPU em telas retina." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner. Defina a altura aqui e a cor via text-*." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
  ],
};
