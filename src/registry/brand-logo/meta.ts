import type { ComponentMeta } from "@/lib/meta";

export const brandLogoMeta: ComponentMeta = {
  slug: "brand-logo",
  name: "Logo de marca",
  exportName: "BrandLogo",
  category: "Logos",
  description:
    "Logo em SVG por nome, em mono (herda a cor do texto) ou nas cores da marca, num tamanho único. Vem com 37 marcas fictícias; o seu logo entra por children.",
  preview: "center",
  usage: { children: '<BrandLogo name="reluz" variant="color" size={26} />' },
  notes: [
    "Os logos incluídos são marcas fictícias, só formas geométricas. Para a sua marca, passe o <svg> como children: ele ocupa o mesmo lado e recebe o mesmo rótulo.",
    "Em mono o desenho usa currentColor, então segue a cor do texto nos temas claro e escuro. Em color cada marca traz a própria paleta.",
    "Cada logo é role=\"img\" com aria-label (o nome da marca, ou label). Com label=\"\" ele some da leitura de tela, útil quando o nome já está ao lado.",
  ],
  presets: [
    { name: "Cores", values: { variant: "color", size: 26 } },
    { name: "Mono", values: { variant: "mono", size: 26 } },
    { name: "Grande", values: { variant: "color", size: 34 } },
  ],
  groups: [
    {
      title: "Logo",
      controls: [
        {
          key: "variant",
          label: "Variante",
          kind: "select",
          options: [
            { value: "color", label: "Cores" },
            { value: "mono", label: "Mono" },
          ],
          default: "color",
        },
        { key: "size", label: "Tamanho", kind: "range", min: 14, max: 40, step: 1, default: 26 },
      ],
    },
  ],
  props: [
    { name: "name", type: "BrandName", default: '"reluz"', description: "Marca incluída: reluz, aurea, brisa, nodo, vetor, pulso e mais 31." },
    { name: "variant", type: '"mono" | "color"', default: '"mono"', description: "Mono herda a cor do texto; color usa as cores da marca." },
    { name: "size", type: "number", default: "20", description: "Lado em px." },
    { name: "label", type: "string", default: "nome da marca", description: "Texto para leitor de tela. Vazio esconde o logo." },
    { name: "children", type: "ReactNode", default: "—", description: "Logo próprio (um <svg>); substitui o desenho incluído." },
    { name: "className", type: "string", default: "—", description: "Classe do logo." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do logo." },
  ],
};
