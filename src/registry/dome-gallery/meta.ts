import type { ComponentMeta } from "@/lib/meta";

export const domeGalleryMeta: ComponentMeta = {
  slug: "dome-gallery",
  name: "Galeria em Cúpula",
  exportName: "DomeGallery",
  category: "Mídia",
  description:
    "Imagens distribuídas numa cúpula 3D que você gira arrastando, com inércia ao soltar. Um clique abre a imagem em destaque, que volta ao seu lugar ao fechar.",
  preview: "fill",
  usage: { className: "h-[520px] w-full" },
  notes: [
    "O componente ocupa o espaço do pai: dê uma altura ao container (className com h-*). O raio da cúpula se recalcula quando o tamanho muda.",
    "Passe suas imagens em images (URLs ou { src, alt }). Com poucas imagens elas se repetem pela cúpula, sem ficarem lado a lado. As de exemplo vêm do picsum.photos.",
    "Teclado e leitor de tela: cada ladrilho é um botão (Enter ou Espaço abre, Esc fecha). Com prefers-reduced-motion não há inércia nem animação de abertura.",
  ],
  presets: [
    { name: "Padrão", values: { fit: 0.8, minRadius: 600, maxVerticalRotationDeg: 0, segments: 34, dragDampening: 2, grayscale: true, overlayBlurColor: "#120f17", imageBorderRadius: "30px" } },
    { name: "Colorida", values: { fit: 0.8, minRadius: 600, maxVerticalRotationDeg: 6, segments: 34, dragDampening: 2, grayscale: false, overlayBlurColor: "#120f17", imageBorderRadius: "30px" } },
    { name: "Cúpula livre", values: { fit: 0.9, minRadius: 500, maxVerticalRotationDeg: 25, segments: 30, dragDampening: 3, grayscale: false, overlayBlurColor: "#0d1117", imageBorderRadius: "18px" } },
    { name: "Papel", values: { fit: 0.8, minRadius: 600, maxVerticalRotationDeg: 4, segments: 34, dragDampening: 1, grayscale: false, overlayBlurColor: "#f3f2ef", imageBorderRadius: "8px" } },
  ],
  groups: [
    {
      title: "Cúpula",
      controls: [
        { key: "fit", label: "Raio (fração do palco)", kind: "range", min: 0.3, max: 1.2, step: 0.05, default: 0.8 },
        {
          key: "fitBasis",
          label: "Referência do raio",
          kind: "select",
          options: [
            { value: "auto", label: "Automática" },
            { value: "min", label: "Menor lado" },
            { value: "max", label: "Maior lado" },
            { value: "width", label: "Largura" },
            { value: "height", label: "Altura" },
          ],
          default: "auto",
        },
        { key: "minRadius", label: "Raio mínimo (px)", kind: "range", min: 200, max: 1200, step: 10, default: 600 },
        { key: "segments", label: "Segmentos", kind: "range", min: 12, max: 60, step: 1, default: 34 },
      ],
    },
    {
      title: "Arrasto",
      controls: [
        { key: "maxVerticalRotationDeg", label: "Inclinação vertical máx. (°)", kind: "range", min: 0, max: 60, step: 1, default: 0 },
        { key: "dragSensitivity", label: "Sensibilidade (px por grau)", kind: "range", min: 5, max: 60, step: 1, default: 20 },
        { key: "dragDampening", label: "Amortecimento (acima de 1 vale 1)", kind: "range", min: 0, max: 2, step: 0.05, default: 2 },
      ],
    },
    {
      title: "Imagem aberta",
      controls: [
        { key: "enlargeTransitionMs", label: "Duração (ms)", kind: "range", min: 0, max: 1200, step: 10, default: 300 },
        { key: "openedImageWidth", label: "Largura", kind: "text", default: "400px" },
        { key: "openedImageHeight", label: "Altura", kind: "text", default: "400px" },
        { key: "openedImageBorderRadius", label: "Raio dos cantos", kind: "text", default: "30px" },
        { key: "padFactor", label: "Margem do palco", kind: "range", min: 0, max: 0.4, step: 0.01, default: 0.25 },
      ],
    },
    {
      title: "Aparência",
      controls: [
        { key: "overlayBlurColor", label: "Cor do fundo", kind: "color", default: "#120f17" },
        { key: "imageBorderRadius", label: "Raio dos ladrilhos", kind: "text", default: "30px" },
        { key: "grayscale", label: "Tons de cinza", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "images", type: "(string | { src: string; alt?: string })[]", default: "20 fotos do picsum.photos", description: "Imagens da cúpula. Se houver menos que ladrilhos, elas se repetem." },
    { name: "fit", type: "number", default: "0.5", description: "Raio da cúpula como fração do lado de referência do palco." },
    { name: "fitBasis", type: '"auto" | "min" | "max" | "width" | "height"', default: '"auto"', description: "Medida do palco usada como referência do raio. Auto usa a largura em palcos largos e o menor lado nos demais." },
    { name: "minRadius", type: "number", default: "600", description: "Raio mínimo da cúpula, em px." },
    { name: "maxRadius", type: "number", default: "Infinity", description: "Raio máximo da cúpula, em px." },
    { name: "padFactor", type: "number", default: "0.25", description: "Margem em volta da imagem aberta, como fração do menor lado do palco." },
    { name: "overlayBlurColor", type: "string", default: '"#120f17"', description: "Cor do fundo e das bordas esfumadas da cúpula." },
    { name: "maxVerticalRotationDeg", type: "number", default: "5", description: "Limite da inclinação vertical ao arrastar, em graus. 0 trava a cúpula na horizontal." },
    { name: "dragSensitivity", type: "number", default: "20", description: "Pixels de arrasto por grau de rotação. Maior = giro mais lento." },
    { name: "enlargeTransitionMs", type: "number", default: "300", description: "Duração da abertura e do fechamento da imagem, em ms." },
    { name: "segments", type: "number", default: "35", description: "Quantas colunas de ladrilhos a cúpula tem. Mais segmentos = ladrilhos menores." },
    { name: "dragDampening", type: "number", default: "2", description: "Quanto o giro continua depois de soltar. Valores acima de 1 são tratados como 1." },
    { name: "openedImageWidth", type: "string", default: '"400px"', description: "Largura da imagem aberta, em qualquer unidade CSS." },
    { name: "openedImageHeight", type: "string", default: '"400px"', description: "Altura da imagem aberta, em qualquer unidade CSS." },
    { name: "imageBorderRadius", type: "string", default: '"30px"', description: "Raio dos cantos de cada ladrilho." },
    { name: "openedImageBorderRadius", type: "string", default: '"30px"', description: "Raio dos cantos da imagem aberta." },
    { name: "grayscale", type: "boolean", default: "true", description: "Mostra as imagens em tons de cinza, inclusive a aberta." },
    { name: "className", type: "string", default: "undefined", description: "Classes do container. Ele ocupa 100% da largura e da altura do pai." },
    { name: "style", type: "CSSProperties", default: "undefined", description: "Estilo do container." },
  ],
};
