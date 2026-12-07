import type { ComponentMeta } from "@/lib/meta";

export const logoWallMeta: ComponentMeta = {
  slug: "logo-wall",
  name: "Parede de logos",
  exportName: "LogoWall",
  category: "Logos",
  description:
    "Grade de logos em cinza com divisórias tracejadas. A cada intervalo, algumas células giram em 3D para outros logos, sem repetir os que estão à vista. No hover o logo ganha cor, sobe e mostra o nome.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "Os logos de exemplo são marcas fictícias. Passe os seus em logos={[{ name, icon }]}: com mais logos do que células, as ondas vão trocando os que estão à vista.",
    "Pausa fora da tela e com a aba escondida. Com prefers-reduced-motion as células trocam por fade, sem giro.",
    "O ícone herda a cor do texto (currentColor) e fica em escala de cinza até o hover; cada logo tem aria-label com o nome.",
  ],
  presets: [
    { name: "Padrão", values: { columns: 5, rows: 2, every: 2200, perWave: 3 } },
    { name: "Faixa", values: { columns: 6, rows: 1, every: 1800, perWave: 2 } },
    { name: "Grade cheia", values: { columns: 4, rows: 3, every: 1500, perWave: 5 } },
  ],
  groups: [
    {
      title: "Grade",
      controls: [
        { key: "columns", label: "Colunas", kind: "range", min: 2, max: 6, step: 1, default: 5 },
        { key: "rows", label: "Linhas", kind: "range", min: 1, max: 3, step: 1, default: 2 },
        { key: "maxWidth", label: "Largura máx. (px)", kind: "range", min: 300, max: 940, step: 10, default: 600 },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "every", label: "Intervalo (ms)", kind: "range", min: 600, max: 6000, step: 100, default: 2200 },
        { key: "perWave", label: "Por onda", kind: "range", min: 1, max: 6, step: 1, default: 3 },
      ],
    },
  ],
  props: [
    { name: "logos", type: "{ name: string; icon: ReactNode }[]", default: "18 marcas fictícias", description: "Os logos. Com mais logos que células, as ondas vão trocando os que estão à vista." },
    { name: "columns", type: "number", default: "5", description: "Colunas da grade." },
    { name: "rows", type: "number", default: "2", description: "Linhas da grade." },
    { name: "every", type: "number", default: "2200", description: "Intervalo entre as ondas, em ms." },
    { name: "perWave", type: "number", default: "3", description: "Quantas células giram em cada onda." },
    { name: "maxWidth", type: "number", default: "600", description: "Largura máxima da grade, em px. Abaixo disso ela acompanha a largura do contêiner." },
    { name: "iconSize", type: "number", default: "30", description: "Lado dos logos de exemplo, em px. Logos próprios definem o próprio tamanho." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilos extras no contêiner." },
  ],
};
