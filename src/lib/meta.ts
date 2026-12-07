export type ControlValue = string | number | boolean;
export type Values = Record<string, ControlValue>;

export type Control =
  | { key: string; label: string; kind: "color"; default: string }
  | { key: string; label: string; kind: "range"; min: number; max: number; step: number; default: number }
  | { key: string; label: string; kind: "toggle"; default: boolean }
  | { key: string; label: string; kind: "select"; options: { value: string; label: string }[]; default: string }
  | { key: string; label: string; kind: "text"; default: string };

export type ComponentMeta = {
  slug: string;
  name: string;
  exportName: string;
  /** nome da categoria como aparece no menu */
  category: string;
  description: string;
  notes: string[];
  /** fill: o componente ocupa a caixa inteira (fundos). center: fica centralizado num palco neutro. */
  preview: "fill" | "center";
  /** mostra o botão "Repetir" (remonta o componente) para animações de entrada */
  replay?: boolean;
  /** como o trecho de "Uso" é montado */
  usage: { className?: string; children?: string };
  presets: { name: string; values: Values }[];
  groups: { title: string; controls: Control[] }[];
  props: { name: string; type: string; default: string; description: string }[];
};

export function defaults(meta: ComponentMeta): Values {
  const out: Values = {};
  for (const g of meta.groups) for (const c of g.controls) out[c.key] = c.default;
  return out;
}

export const CATEGORIES = [
  { name: "Fundos", slug: "fundos" },
  { name: "Botões", slug: "botoes" },
  { name: "Cards", slug: "cards" },
  { name: "Texto", slug: "texto" },
  { name: "IA", slug: "ia" },
  { name: "Física", slug: "fisica" },
  { name: "Logos", slug: "logos" },
  { name: "Chat", slug: "chat" },
  { name: "Cursor", slug: "cursor" },
  { name: "Mídia", slug: "midia" },
  { name: "Micro-interações", slug: "micro" },
  { name: "Seções", slug: "secoes" },
  { name: "Navegação", slug: "navegacao" },
  { name: "Controles", slug: "controles" },
  { name: "Formulários", slug: "formularios" },
  { name: "Sobreposições", slug: "sobreposicoes" },
  { name: "Exibição", slug: "exibicao" },
] as const;

export function categorySlug(name: string) {
  return CATEGORIES.find((c) => c.name === name)?.slug ?? "outros";
}

export function hrefOf(meta: Pick<ComponentMeta, "category" | "slug">) {
  return `/componentes/${categorySlug(meta.category)}/${meta.slug}`;
}
