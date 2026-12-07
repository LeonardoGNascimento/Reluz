import type { ComponentMeta } from "@/lib/meta";

export const clothBannerMeta: ComponentMeta = {
  slug: "cloth-banner",
  name: "Faixa",
  exportName: "ClothBanner",
  category: "Física",
  description:
    "Faixa de tecido pendurada num bastão, com texto bordado e costura. Balança com o vento e dá para pegar e puxar: é uma simulação de pano de verdade.",
  preview: "fill",
  usage: { className: "h-[480px] w-full" },
  notes: [
    "Simulação de tecido por Verlet em 3D (malha 24 × 14 com molas de estrutura, cisalhamento e dobra); as dobras são sombreadas pela normal de cada triângulo.",
    "Sem vento, o tecido para de calcular quando assenta e só volta a rodar quando alguém pega. Fora da tela, pausa.",
    "Com movimento reduzido, o vento desliga; arrastar continua funcionando porque o movimento parte do usuário.",
  ],
  presets: [
    { name: "Floresta", values: { fabric: "#22382f", ink: "#e7eee9", stitch: "#a9bdb2", rod: "#141816" } },
    { name: "Vinho", values: { fabric: "#4a1f24", ink: "#f3e3d3", stitch: "#c79a8f", rod: "#1c1112" } },
    { name: "Linho", values: { fabric: "#e9e2d3", ink: "#2a2722", stitch: "#8a8172", rod: "#3a352d" } },
    { name: "Noite", values: { fabric: "#1b1d24", ink: "#e8e6df", stitch: "#6f7385", rod: "#0c0d10" } },
    { name: "Mostarda", values: { fabric: "#c99a2e", ink: "#2a2112", stitch: "#6e5317", rod: "#2a2112" } },
  ],
  groups: [
    { title: "Conteúdo", controls: [{ key: "text", label: "Texto", kind: "text", default: "NOVO POR AQUI" }] },
    {
      title: "Cores",
      controls: [
        { key: "fabric", label: "Tecido", kind: "color", default: "#22382f" },
        { key: "ink", label: "Texto", kind: "color", default: "#e7eee9" },
        { key: "stitch", label: "Costura", kind: "color", default: "#a9bdb2" },
        { key: "rod", label: "Bastão", kind: "color", default: "#141816" },
      ],
    },
    {
      title: "Física",
      controls: [
        { key: "wind", label: "Vento", kind: "range", min: 0, max: 2, step: 0.05, default: 0.6 },
        { key: "weight", label: "Peso", kind: "range", min: 0.3, max: 2.5, step: 0.05, default: 1 },
        { key: "interactive", label: "Pegar e puxar", kind: "toggle", default: true },
      ],
    },
    {
      title: "Forma",
      controls: [
        { key: "width", label: "Largura", kind: "range", min: 0.4, max: 0.95, step: 0.01, default: 0.78 },
        { key: "aspect", label: "Proporção", kind: "range", min: 0.3, max: 1, step: 0.01, default: 0.56 },
        { key: "hanger", label: "Bastão e cordinhas", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "text", type: "string", default: '"NOVO POR AQUI"', description: "Texto bordado no tecido (vira maiúsculas, encolhe para caber)." },
    { name: "fabric", type: "string", default: '"#22382f"', description: "Cor do tecido." },
    { name: "ink", type: "string", default: '"#e7eee9"', description: "Cor do texto." },
    { name: "stitch", type: "string", default: '"#a9bdb2"', description: "Cor da costura tracejada." },
    { name: "rod", type: "string", default: '"#141816"', description: "Cor do bastão, dos pinos e das cordinhas." },
    { name: "wind", type: "number", default: "0.6", description: "Força do vento. 0 deixa o tecido parado até alguém mexer." },
    { name: "weight", type: "number", default: "1", description: "Peso do tecido; multiplica a gravidade." },
    { name: "width", type: "number", default: "0.78", description: "Largura da faixa em relação ao container (0–1)." },
    { name: "aspect", type: "number", default: "0.56", description: "Proporção altura/largura da faixa." },
    { name: "hanger", type: "boolean", default: "true", description: "Mostra bastão, pinos, prego e cordinhas." },
    { name: "interactive", type: "boolean", default: "true", description: "Permite pegar e puxar o tecido com o ponteiro ou o dedo." },
    { name: "background", type: "string", default: '"transparent"', description: "Fundo do container." },
    { name: "maxDpr", type: "number", default: "2", description: "Limite de densidade de pixels." },
  ],
};
