import type { ComponentMeta } from "@/lib/meta";

export const pearlShineMeta: ComponentMeta = {
  slug: "pearl-shine",
  name: "Brilho perolado",
  exportName: "PearlShine",
  category: "Texto",
  description:
    "Um brilho perolado atravessa o texto devagar, em laço. É só um gradiente recortado no texto e animado em CSS, sem JavaScript.",
  preview: "center",
  replay: true,
  usage: {
    className: "text-[clamp(2.25rem,9vw,4.95rem)] font-semibold tracking-[-0.065em] text-center text-balance",
    children: "Pedir à equipe",
  },
  notes: [
    "Texto real no DOM, selecionável e lido por leitores de tela; o recorte é só visual.",
    "Com movimento reduzido o brilho para e o texto fica na cor base. Use disabled para pará-lo à mão.",
    "Funciona em qualquer tag via as (h1, p, span...). A cor do brilho precisa contrastar com a cor base.",
  ],
  presets: [
    { name: "Padrão", values: { speed: 3.2, width: 22, color: "#86868b" } },
    { name: "Rápido", values: { speed: 1.6, width: 16, color: "#86868b" } },
    { name: "Largo", values: { speed: 5, width: 34, color: "#86868b" } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [{ key: "children", label: "Texto", kind: "text", default: "Pedir à equipe" }],
    },
    {
      title: "Movimento",
      controls: [
        { key: "speed", label: "Segundos por passada", kind: "range", min: 0.8, max: 8, step: 0.1, default: 3.2 },
        { key: "width", label: "Largura do brilho (%)", kind: "range", min: 6, max: 40, step: 1, default: 22 },
        { key: "disabled", label: "Parar", kind: "toggle", default: false },
      ],
    },
    {
      title: "Cores",
      controls: [
        { key: "color", label: "Cor base", kind: "color", default: "#86868b" },
      ],
    },
  ],
  props: [
    { name: "children", type: "ReactNode", default: '"Pedir à equipe"', description: "Texto que recebe o brilho." },
    { name: "as", type: "ElementType", default: '"span"', description: "Tag do elemento." },
    { name: "color", type: "string", default: '"#86868b"', description: "Cor base do texto." },
    { name: "shine", type: "string", default: '"currentColor"', description: "Cor do brilho. Por padrão herda a cor do texto: escura no tema claro, clara no escuro." },
    { name: "speed", type: "number", default: "3.2", description: "Segundos por passada." },
    { name: "width", type: "number", default: "22", description: "Largura do brilho, em %." },
    { name: "disabled", type: "boolean", default: "false", description: "Para de brilhar." },
    { name: "className", type: "string", default: '"text-[clamp(2.25rem,9vw,4.95rem)] font-semibold tracking-[-0.065em] text-center text-balance"', description: "Classes do elemento (tamanho, peso, tracking). Passar a sua substitui o padrão." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do elemento." },
  ],
};
