import type { ComponentMeta } from "@/lib/meta";

const shapes = [
  ["bolha", "Bolha"],
  ["quadradinho", "Quadradinho"],
  ["nuvem", "Nuvem"],
  ["gota", "Gota"],
  ["pilula", "Pílula"],
  ["triangulo", "Triângulo"],
  ["pentagono", "Pentágono"],
  ["fantasma", "Fantasma"],
].map(([value, label]) => ({ value, label }));

export const mascotMeta: ComponentMeta = {
  slug: "mascot",
  name: "Mascote",
  exportName: "Mascot",
  category: "IA",
  description:
    "Mascotes de agente: oito formas que se deformam com mola, olhos que piscam e seguem o cursor, selo do modelo e órbitas em 3D quando o agente pensa.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "O corpo é um único SVG animado por mola: trocar shape ou mood morfa a forma, sem salto. Os olhos são furos no corpo, então funcionam em qualquer fundo.",
    "Em listas grandes use still: o desenho fica parado por dentro (sem piscar, sem seguir o cursor) e o custo cai. Pausa fora da tela e respeita movimento reduzido.",
    "MascotGroup junta até quatro mascotes num quadrado do tamanho de um. O selo e o indicador de digitando usam a variável --reluz-mascot-ring para o aro; defina-a com a cor do fundo.",
  ],
  presets: [
    { name: "Pensando", values: { shape: "bolha", eyes: "ovais", mood: "think", color: "#f08a24" } },
    { name: "Trabalhando", values: { shape: "pilula", eyes: "tracos", mood: "work", color: "#3ecf8e" } },
    { name: "Perguntando", values: { shape: "gota", eyes: "pontos", mood: "ask", color: "#3b93f0" } },
    { name: "Dormindo", values: { shape: "fantasma", eyes: "tracos", mood: "sleep", color: "#8b5cf6" } },
  ],
  groups: [
    {
      title: "Corpo",
      controls: [
        { key: "shape", label: "Forma", kind: "select", default: "bolha", options: shapes },
        {
          key: "eyes",
          label: "Olhos",
          kind: "select",
          default: "ovais",
          options: [
            { value: "ovais", label: "Ovais" },
            { value: "tracos", label: "Traços" },
            { value: "pontos", label: "Pontos" },
            { value: "felpudos", label: "Felpudos" },
          ],
        },
        {
          key: "mood",
          label: "Humor",
          kind: "select",
          default: "think",
          options: [
            { value: "idle", label: "Parado" },
            { value: "think", label: "Pensando" },
            { value: "work", label: "Trabalhando" },
            { value: "talk", label: "Falando" },
            { value: "ask", label: "Perguntando" },
            { value: "done", label: "Pronto" },
            { value: "sleep", label: "Dormindo" },
          ],
        },
        { key: "color", label: "Cor", kind: "color", default: "#f08a24" },
      ],
    },
    {
      title: "Detalhes",
      controls: [
        {
          key: "badge",
          label: "Selo",
          kind: "select",
          default: "",
          options: [
            { value: "", label: "Nenhum" },
            { value: "brilho", label: "Brilho" },
            { value: "asterisco", label: "Asterisco" },
            { value: "espiral", label: "Espiral" },
            { value: "cubo", label: "Cubo" },
            { value: "raio", label: "Raio" },
          ],
        },
        { key: "size", label: "Tamanho", kind: "range", min: 40, max: 200, step: 2, default: 120 },
        { key: "typing", label: "Digitando", kind: "toggle", default: false },
        { key: "follow", label: "Seguir cursor", kind: "toggle", default: true },
        { key: "still", label: "Parado por dentro", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "shape", type: "MascotShape", default: '"bolha"', description: "quadradinho, nuvem, gota, bolha, pilula, triangulo, pentagono ou fantasma." },
    { name: "eyes", type: '"ovais" | "tracos" | "pontos" | "felpudos"', default: '"ovais"', description: "O jeito dos olhos." },
    { name: "mood", type: "MascotMood", default: '"idle"', description: "think ganha órbitas 3D, work balança, talk fala, ask pula com um !, done sorri, sleep fecha os olhos." },
    { name: "color", type: "string", default: '"#f08a24"', description: "Cor do corpo. MASCOT_COLORS traz dez." },
    { name: "badge", type: "MascotBadge", default: "—", description: "Selo escuro no canto: o modelo que move o agente. Nome de ícone ou qualquer ReactNode." },
    { name: "typing", type: "boolean", default: "false", description: "Pílula de digitando ao lado." },
    { name: "size", type: "number", default: "64", description: "Tamanho em px." },
    { name: "follow", type: "boolean", default: "true", description: "Os olhos acompanham o cursor." },
    { name: "still", type: "boolean", default: "false", description: "Desenho parado por dentro, para muitos na tela." },
    { name: "label", type: "string", default: '"Mascote"', description: "aria-label do mascote." },
    { name: "className / style", type: "string / CSSProperties", default: "—", description: "Classes e estilo do contêiner." },
  ],
};
