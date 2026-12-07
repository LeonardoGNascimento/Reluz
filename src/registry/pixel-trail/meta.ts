import type { ComponentMeta } from "@/lib/meta";

export const pixelTrailMeta: ComponentMeta = {
  slug: "pixel-trail",
  name: "Rastro de Pixels",
  exportName: "PixelTrail",
  category: "Cursor",
  description:
    "Rastro de pixels atrás do cursor: as células acendem por onde ele passa e se apagam devagar. Canvas 2D puro, com goo, relevo e brilho opcionais.",
  preview: "fill",
  usage: { className: "h-80 w-full" },
  notes: [
    "O efeito vive dentro do próprio container: o cursor da página não é escondido e nada vaza para fora. Use scope=\"window\" para escutar a página inteira.",
    "Com color=\"currentColor\" (padrão) o pixel acompanha a cor do texto, então funciona nos temas claro e escuro. easingFunction, trailColor e imageSrc só por código.",
    "A demonstração automática (demo) existe para o rastro não ficar vazio sem cursor: o padrão do componente é desligada, mas a prévia daqui a liga. Com movimento reduzido não há fantasma.",
    "Respeita prefers-reduced-motion (rastro curto, sem deriva, gravidade, cintilação nem explosão). O laço de animação só roda enquanto há rastro vivo.",
  ],
  presets: [
    { name: "Padrão", values: { gridSize: 40, trailSize: 0.1, maxAge: 250, shape: "square", gap: 0.08, decay: "fade", flow: 0, gravity: 0, sparkle: 0, shine: 0.6, glow: 0.4 } },
    { name: "Cinzas", values: { gridSize: 56, trailSize: 0.09, maxAge: 900, decay: "dither", flow: 0.4, gravity: -0.4, sparkle: 0.3, shine: 0.2, glow: 0.2 } },
    { name: "Chuva", values: { gridSize: 48, trailSize: 0.07, maxAge: 800, decay: "shrink", flow: 0, gravity: 0.7, sparkle: 0.2, shine: 0.3, glow: 0.1 } },
    { name: "Fita", values: { gridSize: 28, trailSize: 0.14, maxAge: 600, decay: "fade", flow: 0.8, gravity: 0, shine: 0.9, glow: 0.6 } },
  ],
  groups: [
    {
      title: "Rastro",
      controls: [
        { key: "gridSize", label: "Tamanho da grade", kind: "range", min: 12, max: 100, step: 1, default: 40 },
        { key: "trailSize", label: "Tamanho do rastro", kind: "range", min: 0.03, max: 0.3, step: 0.01, default: 0.1 },
        { key: "maxAge", label: "Idade máxima", kind: "range", min: 60, max: 2000, step: 10, default: 250 },
        { key: "interpolate", label: "Interpolar", kind: "range", min: 0, max: 12, step: 1, default: 5 },
      ],
    },
    {
      title: "Pixel",
      controls: [
        {
          key: "shape",
          label: "Forma (sem goo)",
          kind: "select",
          default: "square",
          options: [
            { value: "square", label: "Quadrado" },
            { value: "circle", label: "Círculo" },
            { value: "diamond", label: "Losango" },
          ],
        },
        { key: "gap", label: "Espaçamento", kind: "range", min: 0, max: 0.5, step: 0.01, default: 0.08 },
        {
          key: "decay",
          label: "Decaimento",
          kind: "select",
          default: "fade",
          options: [
            { value: "fade", label: "Esmaecer" },
            { value: "shrink", label: "Encolher" },
            { value: "dither", label: "Dither" },
          ],
        },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "flow", label: "Fluxo", kind: "range", min: 0, max: 1, step: 0.05, default: 0 },
        { key: "gravity", label: "Gravidade", kind: "range", min: -1, max: 1, step: 0.05, default: 0 },
        { key: "sparkle", label: "Cintilar", kind: "range", min: 0, max: 1, step: 0.05, default: 0 },
        { key: "clickBurst", label: "Explosão ao clicar", kind: "toggle", default: false },
        { key: "demo", label: "Demonstração automática", kind: "toggle", default: true },
      ],
    },
    {
      title: "Acabamento",
      controls: [
        { key: "shine", label: "Relevo", kind: "range", min: 0, max: 1, step: 0.05, default: 0.6 },
        { key: "glow", label: "Brilho", kind: "range", min: 0, max: 1, step: 0.05, default: 0.4 },
      ],
    },
  ],
  props: [
    { name: "gridSize", type: "number", default: "40", description: "Quantidade de pixels no lado maior." },
    { name: "trailSize", type: "number", default: "0.1", description: "Diâmetro do pincel do rastro, como fração do lado maior." },
    { name: "maxAge", type: "number", default: "250", description: "Quanto tempo dura cada parte do rastro, em ms." },
    { name: "interpolate", type: "number", default: "5", description: "Pontos intermediários que preenchem as lacunas em movimentos rápidos. Mais pontos deixam mais suave." },
    { name: "easingFunction", type: "(x: number) => number", default: "x => x", description: "Curva de como o rastro cresce e se apaga." },
    { name: "color", type: "string", default: '"currentColor"', description: "Cor do pixel. Qualquer cor CSS; currentColor herda a cor do texto." },
    { name: "trailColor", type: "string", default: "undefined", description: "Segunda cor para a qual o rastro muda conforme envelhece. Omita para uma cor só." },
    { name: "gooeyFilter", type: "{ strength: number } | false", default: "{ strength: 2 }", description: "Funde pixels vizinhos em bolhas. Intensidade maior arredonda mais. false deixa os pixels separados." },
    { name: "shape", type: '"square" | "circle" | "diamond"', default: '"square"', description: "Formato de cada pixel quando o goo está desligado." },
    { name: "gap", type: "number", default: "0.08", description: "Espaço entre pixels, como fração do pixel (sem goo)." },
    { name: "decay", type: '"fade" | "shrink" | "dither"', default: '"fade"', description: "Como os pixels somem: esmaecendo, encolhendo ou em padrão de dither." },
    { name: "flow", type: "number", default: "0", description: "O quanto o rastro continua derivando na direção do movimento, de 0 a 1." },
    { name: "gravity", type: "number", default: "0", description: "Faz o rastro cair ao esmaecer. Negativo faz subir, de -1 a 1." },
    { name: "sparkle", type: "number", default: "0", description: "Faz os pixels que esmaecem cintilarem, de 0 a 1." },
    { name: "shine", type: "number", default: "0.6", description: "Relevo em cada pixel: junta, núcleo claro e realce no topo, de 0 a 1." },
    { name: "glow", type: "number", default: "0.4", description: "Brilho suave ao redor do rastro, de 0 a 1." },
    { name: "clickBurst", type: "boolean", default: "false", description: "Ao clicar, um anel de rastro se espalha a partir do cursor." },
    { name: "demo", type: "boolean", default: "false", description: "Demonstração automática: um cursor fantasma desenha o rastro sozinho. Para quando o cursor de verdade entra e retoma 1,5 s depois que ele sai. Desligada com movimento reduzido." },
    { name: "imageSrc", type: "string", default: "undefined", description: "Imagem revelada pelo rastro: cada pixel assume a cor da imagem sob ele (mesma origem ou CORS liberado)." },
    { name: "scope", type: '"container" | "window"', default: '"container"', description: "Onde o ponteiro é escutado: só no container ou na página inteira." },
    { name: "dpr", type: "number", default: "auto", description: "Densidade máxima de pixels do canvas, limitada a 2." },
  ],
};
