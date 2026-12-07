import type { ComponentMeta } from "@/lib/meta";

export const rollingNumberMeta: ComponentMeta = {
  slug: "rolling-number",
  name: "Contador",
  exportName: "RollingNumber",
  category: "Texto",
  description:
    "Odômetro: cada dígito é uma fita de 0 a 9 que rola com mola até o novo valor. Separadores e símbolos ficam parados.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "Dígitos que surgem ou somem (de 999 para 1.000) entram e saem com largura e opacidade animadas.",
    "O valor formatado fica em texto real com aria-live polite; as fitas são ocultas. Com movimento reduzido a troca é direta.",
    "Em percent, value é em pontos percentuais: 12.5 vira 12,5%.",
  ],
  presets: [
    { name: "Número", values: { value: 48250, format: "number", decimals: 0, locale: "pt-BR", prefix: "", suffix: "" } },
    { name: "Moeda", values: { value: 12840, format: "currency", decimals: 2, locale: "pt-BR", prefix: "", suffix: "" } },
    { name: "Percentual", values: { value: 72, format: "percent", decimals: 1, locale: "pt-BR", prefix: "", suffix: "" } },
    { name: "Compacto", values: { value: 98000, format: "compact", decimals: 1, locale: "pt-BR", prefix: "", suffix: "" } },
  ],
  groups: [
    {
      title: "Valor",
      controls: [
        { key: "value", label: "Valor", kind: "range", min: 0, max: 100000, step: 1, default: 48250 },
        {
          key: "format",
          label: "Formato",
          kind: "select",
          options: [
            { value: "number", label: "Número" },
            { value: "currency", label: "Moeda (BRL)" },
            { value: "percent", label: "Porcentagem" },
            { value: "compact", label: "Compacto" },
          ],
          default: "number",
        },
        { key: "decimals", label: "Casas decimais", kind: "range", min: 0, max: 4, step: 1, default: 0 },
        {
          key: "locale",
          label: "Locale",
          kind: "select",
          options: [
            { value: "pt-BR", label: "pt-BR" },
            { value: "en-US", label: "en-US" },
            { value: "de-DE", label: "de-DE" },
          ],
          default: "pt-BR",
        },
        { key: "prefix", label: "Prefixo", kind: "text", default: "" },
        { key: "suffix", label: "Sufixo", kind: "text", default: "" },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "stiffness", label: "Rigidez da mola", kind: "range", min: 40, max: 300, step: 5, default: 110 },
        { key: "size", label: "Tamanho", kind: "range", min: 24, max: 120, step: 2, default: 64 },
      ],
    },
  ],
  props: [
    { name: "value", type: "number", default: "—", description: "Valor exibido. Em percent, é em pontos percentuais." },
    { name: "format", type: '"number" | "currency" | "percent" | "compact"', default: '"number"', description: "Formato passado ao Intl.NumberFormat." },
    { name: "decimals", type: "number", default: "2 em moeda, 0 nos outros", description: "Casas decimais fixas." },
    { name: "locale", type: "string", default: '"pt-BR"', description: "Locale do Intl.NumberFormat." },
    { name: "currency", type: "string", default: '"BRL"', description: 'Código da moeda quando format é "currency".' },
    { name: "stiffness", type: "number", default: "110", description: "Rigidez da mola das fitas. Maior = rola mais rápido." },
    { name: "size", type: "number", default: "64", description: "Tamanho máximo da fonte em px. Encolhe em telas estreitas." },
    { name: "prefix", type: "string", default: "—", description: "Texto fixo antes do número." },
    { name: "suffix", type: "string", default: "—", description: "Texto fixo depois do número." },
    { name: "className", type: "string", default: "—", description: "Classe do contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
  ],
};
