import type { ComponentMeta } from "@/lib/meta";

export const electricLogoMeta: ComponentMeta = {
  slug: "electric-logo",
  name: "Logo elétrico",
  exportName: "ElectricLogo",
  category: "Logos",
  description:
    "Um logo contornado por eletricidade viva: fios que estalam, arcos que saltam da borda e o cursor que carrega a corrente. Funciona com qualquer imagem, traçada pelo alpha.",
  preview: "fill",
  usage: { className: "h-[420px] w-full" },
  notes: [
    "O contorno vem da imagem: PNG/SVG transparente é traçado pelo alpha; imagem opaca, removendo a cor de fundo. Imagens de outro domínio precisam de CORS liberado.",
    "Pausa fora da tela e, com movimento reduzido no sistema, desenha um quadro parado sem arcos. Em theme=\"auto\" segue a classe `dark` do <html>.",
    "O logo de exemplo é a marca reluz (círculo com recortes). Passe a sua marca em `src`; `onRender` entrega o canvas a cada frame, para reflexos ao vivo.",
  ],
  presets: [
    { name: "Violeta", values: { color: "#ecc7ff", glowColor: "#ad6dff" } },
    { name: "Azul", values: { color: "#d6ecff", glowColor: "#3d8bff" } },
    { name: "Brasa", values: { color: "#ffe3b8", glowColor: "#ff7a1f" } },
    { name: "Verde", values: { color: "#d8ffe9", glowColor: "#22c97a" } },
    { name: "Tempestade", values: { strands: 6, bend: 1.2, crackle: 2.5, arcs: 2.5, flicker: 1, speed: 3.5 } },
  ],
  groups: [
    {
      title: "Cores",
      controls: [
        { key: "color", label: "Cor", kind: "color", default: "#ecc7ff" },
        { key: "glowColor", label: "Cor do brilho", kind: "color", default: "#ad6dff" },
        {
          key: "theme",
          label: "Fundo",
          kind: "select",
          options: [
            { value: "auto", label: "Automático" },
            { value: "dark", label: "Escuro" },
            { value: "light", label: "Claro" },
          ],
          default: "auto",
        },
      ],
    },
    {
      title: "Forma",
      controls: [
        { key: "scale", label: "Escala", kind: "range", min: 0.2, max: 1, step: 0.05, default: 0.7 },
        { key: "intensity", label: "Intensidade", kind: "range", min: 0, max: 2, step: 0.05, default: 1 },
        { key: "glow", label: "Brilho", kind: "range", min: 0, max: 2.5, step: 0.05, default: 1 },
        { key: "fill", label: "Preenchimento", kind: "range", min: 0, max: 1, step: 0.05, default: 0 },
      ],
    },
    {
      title: "Fios",
      controls: [
        { key: "thickness", label: "Espessura", kind: "range", min: 0.5, max: 5, step: 0.1, default: 1.5 },
        { key: "strands", label: "Fios", kind: "range", min: 1, max: 6, step: 1, default: 4 },
        { key: "bend", label: "Curvatura", kind: "range", min: 0, max: 2, step: 0.05, default: 0.6 },
        { key: "crackle", label: "Estalo", kind: "range", min: 0, max: 4, step: 0.1, default: 1.5 },
        { key: "arcs", label: "Arcos", kind: "range", min: 0, max: 3, step: 0.1, default: 1 },
        { key: "flicker", label: "Cintilação", kind: "range", min: 0, max: 1.5, step: 0.05, default: 0.6 },
        { key: "speed", label: "Velocidade", kind: "range", min: 0, max: 6, step: 0.1, default: 2.5 },
      ],
    },
    {
      title: "Cursor",
      controls: [
        { key: "interactive", label: "Interativo", kind: "toggle", default: true },
        { key: "cursorIntensity", label: "Intensidade do cursor", kind: "range", min: 0, max: 1.5, step: 0.05, default: 0.75 },
        { key: "cursorRadius", label: "Raio do cursor", kind: "range", min: 20, max: 260, step: 5, default: 100 },
      ],
    },
  ],
  props: [
    { name: "src", type: "string", default: "ícone de exemplo", description: "URL de qualquer imagem. SVG e PNG transparentes são traçados pelo alpha; imagens opacas, removendo a cor de fundo." },
    { name: "color", type: "string", default: '"#ecc7ff"', description: "Cor do núcleo quente de cada fio." },
    { name: "glowColor", type: "string", default: '"#ad6dff"', description: "Cor do brilho ao redor dos fios, do bloom e do preenchimento interno." },
    { name: "scale", type: "number", default: "0.7", description: "Tamanho do logo como fração do contêiner. O brilho e os arcos se estendem além dele." },
    { name: "intensity", type: "number", default: "1", description: "Brilho geral do efeito." },
    { name: "glow", type: "number", default: "1", description: "Intensidade do halo ao redor dos fios e do bloom suave ao redor da forma." },
    { name: "thickness", type: "number", default: "1.5", description: "Largura do fio principal, em px. Os satélites são mais finos e todo fio engrossa e afina ao fluir." },
    { name: "strands", type: "number", default: "4", description: "Filamentos que traçam o contorno, de 1 a 6. Os extras surgem e somem ao longo da borda." },
    { name: "bend", type: "number", default: "0.6", description: "Quanto os fios balançam e ondulam longe do contorno. O principal fica mais perto." },
    { name: "crackle", type: "number", default: "1.5", description: "Tamanho do amassado fino ao longo de cada fio e arco." },
    { name: "arcs", type: "number", default: "1", description: "Com que frequência arcos curtos saltam da borda e pousam mais adiante. 0 desativa." },
    { name: "flicker", type: "number", default: "0.6", description: "Quanto o efeito inteiro pulsa e cada fio cintila." },
    { name: "fill", type: "number", default: "0", description: "Brilho translúcido dentro da forma, mais forte perto das bordas." },
    { name: "speed", type: "number", default: "2.5", description: "Velocidade da animação. 0 congela o quadro atual." },
    { name: "interactive", type: "boolean", default: "true", description: "Passar o mouse carrega o relâmpago ao redor do cursor; o clique envia uma ondulação com uma rajada de arcos." },
    { name: "cursorIntensity", type: "number", default: "0.75", description: "Força da carga ao redor do cursor. 0 desativa a carga no hover." },
    { name: "cursorRadius", type: "number", default: "100", description: "Raio da área carregada ao redor do cursor, em px." },
    { name: "theme", type: '"auto" | "dark" | "light"', default: '"auto"', description: "Fundo sobre o qual o logo fica. Escuro renderiza luz emitida; claro, tinta elétrica com núcleo branco. Auto segue a classe dark do <html>." },
    { name: "onRender", type: "(canvas: HTMLCanvasElement) => void", default: "undefined", description: "Chamado logo após cada frame. Copie o canvas de forma síncrona para capturar o frame atual." },
  ],
};
