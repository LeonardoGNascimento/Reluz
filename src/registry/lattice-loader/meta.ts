import type { ComponentMeta } from "@/lib/meta";

export const latticeLoaderMeta: ComponentMeta = {
  slug: "lattice-loader",
  name: "Indicador em grade",
  exportName: "LatticeLoader",
  category: "IA",
  description:
    "Indicador de que o agente está pensando: uma grade de pontos com padrões que correm e o tempo ao lado. Ao terminar, a grade vira uma marcação ou uma cruz e o cronômetro para.",
  preview: "center",
  usage: { className: "text-neutral-900 dark:text-neutral-100" },
  notes: [
    "O status controla tudo: working corre a onda, done congela e vira marcação, error vira cruz. Passe elapsed para controlar o tempo.",
    "A cor padrão é currentColor e herda a do texto, então funciona nos dois temas. Só usa opacity e animação CSS.",
    "Com movimento reduzido as células piscam juntas, devagar. O texto de status fica em um aria-live via role=\"status\".",
  ],
  presets: [
    { name: "Pensando", values: { status: "working" } },
    { name: "Pronto", values: { status: "done" } },
    { name: "Falhou", values: { status: "error" } },
  ],
  groups: [
    {
      title: "Estado",
      controls: [
        {
          key: "status",
          label: "Status",
          kind: "select",
          default: "working",
          options: [
            { value: "working", label: "Trabalhando" },
            { value: "done", label: "Concluído" },
            { value: "error", label: "Erro" },
          ],
        },
        { key: "label", label: "Rótulo", kind: "text", default: "Pensando" },
        { key: "doneLabel", label: "Rótulo de concluído", kind: "text", default: "Pronto em" },
        { key: "errorLabel", label: "Rótulo de erro", kind: "text", default: "Falhou após" },
        { key: "showTimer", label: "Mostrar cronômetro", kind: "toggle", default: true },
      ],
    },
    {
      title: "Grade",
      controls: [
        {
          key: "grid",
          label: "Células por lado",
          kind: "select",
          default: "3",
          options: [
            { value: "3", label: "3 x 3" },
            { value: "4", label: "4 x 4" },
          ],
        },
        {
          key: "shape",
          label: "Forma",
          kind: "select",
          default: "round",
          options: [
            { value: "round", label: "Redonda" },
            { value: "square", label: "Quadrada" },
          ],
        },
        { key: "cellSize", label: "Tamanho da célula", kind: "range", min: 3, max: 14, step: 1, default: 6 },
        { key: "gap", label: "Espaçamento", kind: "range", min: 1, max: 8, step: 1, default: 2 },
        { key: "fontSize", label: "Tamanho da fonte", kind: "range", min: 10, max: 28, step: 1, default: 14 },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "step", label: "Passo (ms)", kind: "range", min: 30, max: 240, step: 5, default: 90 },
        { key: "idleOpacity", label: "Opacidade em repouso", kind: "range", min: 0, max: 0.5, step: 0.01, default: 0.15 },
        { key: "glow", label: "Brilho", kind: "toggle", default: false },
      ],
    },
    {
      title: "Cores",
      controls: [
        { key: "doneColor", label: "Concluído", kind: "color", default: "#22c55e" },
        { key: "errorColor", label: "Erro", kind: "color", default: "#ef4444" },
      ],
    },
  ],
  props: [
    { name: "label", type: "string", default: '"Pensando"', description: "O verbo durante o trabalho." },
    { name: "doneLabel", type: "string", default: '"Pronto em"', description: "O verbo quando o status vira done; o tempo congelado o acompanha." },
    { name: "errorLabel", type: "string", default: '"Falhou após"', description: "O verbo quando o status vira error." },
    { name: "status", type: '"working" | "done" | "error"', default: '"working"', description: "Controla tudo: a onda corre ou congela e se dissolve em marcação ou cruz, e o cronômetro para." },
    { name: "pattern", type: "string | { cells, loop?, scale?, lit? }", default: '"orbit"', description: "Geometria da onda. Em 3x3: arrow, dots, orbit, ripple, snake, spiral. Em 4x4: sweep, spin, rain, pulse, orbit, snake. Um objeto dá o atraso por célula em unidades de passo (null = buraco), loop, escala e lit (0.25, 0.35, 0.45 ou 0.62)." },
    { name: "grid", type: "3 | 4", default: "3", description: "Células por lado. Cada tamanho tem seus padrões e sua marcação." },
    { name: "shape", type: '"square" | "round"', default: '"round"', description: "Ladrilhos arredondados ou pontos." },
    { name: "color", type: "string", default: '"currentColor"', description: "Tinta das células, do verbo e do cronômetro." },
    { name: "doneColor", type: "string", default: '"#22c55e"', description: "Cor da marcação." },
    { name: "errorColor", type: "string", default: '"#ef4444"', description: "Cor da cruz." },
    { name: "cellSize", type: "number", default: "6", description: "Lado da célula em pixels." },
    { name: "gap", type: "number", default: "2", description: "Junta entre células em pixels." },
    { name: "fontSize", type: "number", default: "14", description: "Tamanho do verbo em pixels; o cronômetro escala junto." },
    { name: "step", type: "number", default: "90", description: "Milissegundos entre células vizinhas acendendo; o ciclo escala com isso." },
    { name: "idleOpacity", type: "number", default: "0.15", description: "Visibilidade da silhueta apagada." },
    { name: "glow", type: "boolean", default: "false", description: "Halo nas células acesas e na marca." },
    { name: "glowColor", type: "string", default: '""', description: "Cor do halo. Vazio segue a tinta." },
    { name: "showTimer", type: "boolean", default: "true", description: "Mostra o cronômetro ao vivo." },
    { name: "elapsed", type: "number", default: "—", description: "Segundos decorridos controlados. Quando definido, o relógio interno não roda." },
  ],
};
