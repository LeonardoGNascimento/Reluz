import type { ComponentMeta } from "@/lib/meta";

const MATERIALS = [
  { value: "purple", label: "Roxo" },
  { value: "metal", label: "Metal" },
  { value: "ember", label: "Brasa" },
  { value: "ocean", label: "Oceano" },
  { value: "mint", label: "Menta" },
  { value: "gold", label: "Ouro" },
];

export const logoSwirlMeta: ComponentMeta = {
  slug: "logo-swirl",
  name: "Logo Swirl",
  exportName: "LogoSwirl",
  category: "Logos",
  description:
    "O ícone do app numa placa de material líquido. Ao trocar o material, uma luz em meia-tinta contorna a placa pelos dois lados e muda o material por onde passa. Funciona com qualquer logo.",
  preview: "fill",
  usage: { className: "h-[460px]" },
  notes: [
    "Só o contorno do logo é usado. Em imagem sem transparência, o logo é separado do fundo pela cor; use SVG ou PNG com fundo transparente para o melhor resultado.",
    "Tudo é desenhado num canvas 2D, sem dependências. O desenho só roda durante a troca e, com o sistema pedindo menos movimento, o material troca na hora.",
    "O seletor é um radiogroup: setas, Home e End trocam o material. Para uma cor sua, use logoSwirlMaterialFrom(\"#ff5a1f\", \"Laranja\").",
  ],
  presets: [
    { name: "Claro", values: { scene: "light", material1: "purple", material2: "metal" } },
    { name: "Escuro", values: { scene: "dark", material1: "purple", material2: "metal" } },
    { name: "Brasa e ouro", values: { scene: "light", material1: "ember", material2: "gold" } },
    { name: "Oceano e menta", values: { scene: "dark", material1: "ocean", material2: "mint" } },
  ],
  groups: [
    {
      title: "Materiais",
      controls: [
        { key: "material1", label: "Material 1", kind: "select", options: MATERIALS, default: "purple" },
        { key: "material2", label: "Material 2", kind: "select", options: MATERIALS, default: "metal" },
        {
          key: "scene",
          label: "Cena",
          kind: "select",
          options: [
            { value: "light", label: "Clara" },
            { value: "dark", label: "Escura" },
          ],
          default: "light",
        },
      ],
    },
    {
      title: "Placa",
      controls: [
        { key: "logoScale", label: "Tamanho do logo", kind: "range", min: 0.3, max: 0.8, step: 0.01, default: 0.56 },
        { key: "duration", label: "Duração da troca (s)", kind: "range", min: 0.2, max: 2, step: 0.02, default: 0.62 },
        { key: "autoplay", label: "Troca sozinha (s, 0 desliga)", kind: "range", min: 0, max: 6, step: 0.5, default: 2.5 },
        { key: "showToggle", label: "Seletor embaixo", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "logo", type: "string", default: "marca reluz", description: "Imagem do logo: SVG, PNG ou data URL. Só o contorno é usado; borda vazia é cortada e, numa imagem sem transparência, o logo é separado do fundo pela cor." },
    { name: "materials", type: "(nome | LogoSwirlMaterial)[]", default: '["purple", "metal"]', description: "Os materiais do seletor. Nomes prontos: purple, metal, ember, ocean, mint, gold." },
    { name: "value / defaultValue / onChange", type: "number / (i) => void", default: "—", description: "Material ativo, controlado ou não." },
    { name: "autoplay", type: "number", default: "0", description: "Troca sozinha a cada N segundos; pausa com o ponteiro em cima ou com foco." },
    { name: "duration", type: "number", default: "0.62", description: "Duração da troca, em segundos." },
    { name: "logoScale", type: "number", default: "0.56", description: "Fração da placa que o logo ocupa." },
    { name: "plateSize", type: 'number | "auto"', default: '"auto"', description: "Lado da placa em px. Auto acompanha o tamanho do componente." },
    { name: "scene", type: '"dark" | "light"', default: '"dark"', description: "Fundo escuro (com a luz branca) ou claro (a luz vira a cor do material)." },
    { name: "showToggle", type: "boolean", default: "true", description: "Mostra o seletor de vidro embaixo." },
    { name: "height", type: "number | string", default: '"100%"', description: "Altura do componente (mínimo de 300 px)." },
  ],
};
