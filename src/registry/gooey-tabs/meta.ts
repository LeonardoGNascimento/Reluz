import type { ComponentMeta } from "@/lib/meta";

export const gooeyTabsMeta: ComponentMeta = {
  slug: "gooey-tabs",
  name: "Abas de Pasta",
  exportName: "GooeyTabs",
  category: "Cards",
  description:
    "Abas de pasta de arquivos: a aba ativa é parte do corpo da pasta e, ao trocar, escorrega até a nova posição se esticando como gota. A lista de arquivos entra com fade e deslocamento em sequência.",
  preview: "center",
  replay: true,
  usage: { className: "mx-auto" },
  notes: [
    "A fusão é um filtro SVG (desfoque + limiar de alfa) só na camada de fundo; textos ficam fora dele e continuam nítidos e selecionáveis.",
    "Teclado: setas, Home e End trocam de aba (padrão WAI-ARIA tablist). Com movimento reduzido a aba troca sem mola.",
    "Controlável com value/onValueChange; sem value, usa defaultValue. A cor da pasta acompanha o tema via color-scheme, ou passe surface (cor opaca).",
  ],
  presets: [
    { name: "Padrão", values: { blur: 12, bounce: 0.25, showMeta: true } },
    { name: "Mole", values: { blur: 14, bounce: 0.8, showMeta: true } },
    { name: "Firme", values: { blur: 8, bounce: 0, showMeta: false } },
  ],
  groups: [
    {
      title: "Movimento",
      controls: [
        { key: "blur", label: "Fusão", kind: "range", min: 2, max: 16, step: 1, default: 12 },
        { key: "bounce", label: "Elasticidade", kind: "range", min: 0, max: 1, step: 0.05, default: 0.25 },
      ],
    },
    {
      title: "Conteúdo",
      controls: [{ key: "showMeta", label: "Tamanho e data", kind: "toggle", default: true }],
    },
  ],
  props: [
    { name: "tabs", type: "{ id: string; label: string; files: { name: string; meta?: string }[] }[]", default: "anos de exemplo", description: "Abas e a lista de arquivos de cada uma." },
    { name: "value", type: "string", default: "—", description: "Id da aba ativa (modo controlado)." },
    { name: "defaultValue", type: "string", default: "primeira aba", description: "Aba inicial no modo não controlado." },
    { name: "onValueChange", type: "(id: string) => void", default: "—", description: "Chamado ao trocar de aba." },
    { name: "surface", type: "string", default: "cinza do tema", description: "Cor opaca da pasta. O filtro de fusão não funciona com cor translúcida." },
    { name: "blur", type: "number", default: "12", description: "Desfoque do filtro, em px: quanto maior, mais arredondada a junção." },
    { name: "bounce", type: "number", default: "0.25", description: "Elasticidade da mola da aba (0 a 1)." },
    { name: "showMeta", type: "boolean", default: "true", description: "Mostra tamanho e data à direita de cada arquivo." },
    { name: "className", type: "string", default: "—", description: "Classes do container (largura máxima padrão de 560px)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do container." },
  ],
};
