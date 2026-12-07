import type { ComponentMeta } from "@/lib/meta";

const opt = (value: string, label: string) => ({ value, label });

export const chromaticButtonMeta: ComponentMeta = {
  slug: "chromatic-button",
  name: "Botão cromático",
  exportName: "ChromaticButton",
  category: "Botões",
  description:
    "Botão tátil de silhueta macia cuja superfície é um campo de cor que flui, com reflexos cromáticos projetados numa esfera: o miolo é liso, a borda ganha franjas de matiz e um crescente de sombra que passeia.",
  preview: "fill",
  replay: true,
  usage: { className: "", children: "Começar agora" },
  notes: [
    "A superfície é um shader WebGL desenhado num canvas dentro do <button>; sem WebGL, o botão cai num degradê de CSS na mesma cor. Pausa fora da tela e respeita prefers-reduced-motion (quadro estático, sem entrada).",
    "O tamanho padrão é 165×48 px com texto branco; para um botão redondo, dê width e height iguais em `style` (min-width 0). `borderRadius` é % do lado menor: 50 vira pílula num botão largo e círculo num quadrado.",
    "Nos modos de cor fixa e de degradê o matiz não muda; só os reflexos e as sombras se movem. `paused` + `phase` servem para fixar uma composição em captura ou pôster.",
  ],
  presets: [
    { name: "Espectro", values: { colorMode: "spectrum", color: "#b126ff" } },
    { name: "Cor fixa", values: { colorMode: "fixed", color: "#ff5a1f" } },
    { name: "Degradê de duas cores", values: { colorMode: "gradient-2", color: "#b126ff", color2: "#ff177c" } },
    { name: "Degradê de três cores", values: { colorMode: "gradient-3", color: "#b126ff", color2: "#ff177c", color3: "#35d3ff" } },
  ],
  groups: [
    {
      title: "Prévia",
      controls: [
        {
          key: "example",
          label: "Exemplo",
          kind: "select",
          options: [opt("message", "Barra de mensagem"), opt("button", "Botão"), opt("icons", "Botões de ícone")],
          default: "message",
        },
        {
          key: "hoverEffect",
          label: "Efeito no hover",
          kind: "select",
          options: [opt("none", "Nenhum"), opt("brighten", "Acender"), opt("flow", "Fluxo de cor"), opt("spotlight", "Seguir o ponteiro")],
          default: "brighten",
        },
      ],
    },
    {
      title: "Entrada",
      controls: [
        {
          key: "entrance",
          label: "Animação",
          kind: "select",
          options: [opt("blur-up", "Desfoque + subida"), opt("zoom", "Zoom"), opt("none", "Nenhuma")],
          default: "blur-up",
        },
        { key: "entranceSpeed", label: "Velocidade (×)", kind: "range", min: 0.25, max: 4, step: 0.05, default: 1 },
        { key: "entranceBlur", label: "Desfoque (px)", kind: "range", min: 0, max: 30, step: 1, default: 10 },
        { key: "entranceDistance", label: "Distância da subida (px)", kind: "range", min: 0, max: 80, step: 1, default: 20 },
        { key: "entranceScale", label: "Escala inicial", kind: "range", min: 0.2, max: 1, step: 0.01, default: 0.65 },
      ],
    },
    {
      title: "Material",
      controls: [
        {
          key: "colorMode",
          label: "Fluxo de cor",
          kind: "select",
          options: [opt("spectrum", "Espectro completo"), opt("fixed", "Cor fixa"), opt("gradient-2", "Degradê de 2 cores"), opt("gradient-3", "Degradê de 3 cores")],
          default: "spectrum",
        },
        { key: "borderRadius", label: "Raio do canto (%)", kind: "range", min: 0, max: 50, step: 1, default: 50 },
        { key: "color", label: "Cor inicial", kind: "color", default: "#b126ff" },
        { key: "color2", label: "Segunda cor", kind: "color", default: "#ff177c" },
        { key: "color3", label: "Terceira cor", kind: "color", default: "#35d3ff" },
        { key: "feather", label: "Suavizar borda", kind: "range", min: 0, max: 100, step: 1, default: 100 },
        { key: "projectionScale", label: "Escala da projeção (°)", kind: "range", min: 60, max: 180, step: 0.1, default: 174.7 },
        { key: "intensity", label: "Brilho", kind: "range", min: 0.2, max: 2.5, step: 0.05, default: 1.4 },
        { key: "grain", label: "Grão", kind: "range", min: 0, max: 0.4, step: 0.005, default: 0.105 },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "speed", label: "Velocidade", kind: "range", min: 0, max: 3, step: 0.05, default: 0.7 },
        { key: "phase", label: "Fase inicial", kind: "range", min: 0, max: 100, step: 0.5, default: 0 },
        { key: "seed", label: "Semente", kind: "range", min: 0, max: 99, step: 1, default: 7 },
        { key: "paused", label: "Pausado", kind: "toggle", default: false },
      ],
    },
    {
      title: "Botão",
      controls: [
        { key: "children", label: "Texto", kind: "text", default: "Começar agora" },
        { key: "disabled", label: "Desativado", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "speed", type: "number", default: "0.7", description: "Velocidade do fluxo de cor e dos reflexos. 0 congela o quadro atual." },
    { name: "color", type: "string", default: '"#b126ff"', description: "Matiz inicial do espectro, cor fixa ou primeira parada do degradê (hexadecimal)." },
    { name: "colorMode", type: "'fixed' | 'gradient-2' | 'gradient-3' | 'spectrum'", default: '"spectrum"', description: "Espectro completo, cor fixa ou degradê no tempo entre 2 ou 3 cores. Os reflexos se movem em todos os modos." },
    { name: "color2", type: "string", default: '"#ff177c"', description: "Segunda cor do degradê (modos de 2 e 3 cores)." },
    { name: "color3", type: "string", default: '"#35d3ff"', description: "Terceira cor, só no modo de 3 cores." },
    { name: "feather", type: "number", default: "100", description: "Suaviza a borda dos reflexos projetados." },
    { name: "borderRadius", type: "number", default: "50", description: "Raio do canto em % do lado menor. 50 faz pílula num botão largo e círculo num quadrado." },
    { name: "projectionScale", type: "number", default: "174.7", description: "Ângulo da projeção esférica, em graus. Menor deixa a borda menos dramática." },
    { name: "intensity", type: "number", default: "1.4", description: "Brilho do campo de cor e dos reflexos da borda." },
    { name: "grain", type: "number", default: "0.105", description: "Grão fino e fixo sobre a cor. 0 remove." },
    { name: "phase", type: "number", default: "0", description: "Deslocamento da posição inicial, de 0 a 100. Use com paused para fixar uma composição." },
    { name: "seed", type: "number", default: "7", description: "Semente da variação do campo." },
    { name: "paused", type: "boolean", default: "false", description: "Segura o quadro atual; ao soltar, o fluxo continua de onde parou." },
    { name: "hoverEffect", type: "'none' | 'brighten' | 'flow' | 'spotlight'", default: '"brighten"', description: "No hover ou foco: acender (sobe 2 px), acelerar o fluxo, ou seguir o ponteiro com elástico e reflexos. Desativado não reage." },
    { name: "entrance", type: "'blur-up' | 'zoom' | 'none'", default: '"blur-up"', description: "Animação de montagem. Movimento reduzido desliga." },
    { name: "entranceSpeed", type: "number", default: "1", description: "Multiplicador da entrada. 1× leva 700 ms no desfoque + subida e 600 ms no zoom." },
    { name: "entranceBlur", type: "number", default: "10", description: "Desfoque inicial da entrada 'blur-up', em px." },
    { name: "entranceDistance", type: "number", default: "20", description: "Subida da entrada 'blur-up', em px." },
    { name: "entranceScale", type: "number", default: "0.65", description: "Escala inicial da entrada 'zoom' (0,65 = 65%)." },
    { name: "children", type: "ReactNode", default: '"Começar agora"', description: "Texto ou ícones. Botão só de ícone precisa de aria-label." },
    { name: "...button", type: "ButtonHTMLAttributes", default: "—", description: "Atributos do <button> e ref: onClick, disabled, type, aria-*, className, style." },
  ],
};
