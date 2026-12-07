import type { ComponentMeta } from "@/lib/meta";

export const themeSwapMeta: ComponentMeta = {
  slug: "theme-swap",
  name: "Troca de tema",
  exportName: "ThemeSwap",
  category: "Botões",
  description:
    "Botão de trocar tema em seis estilos, cada um com a sua revelação: círculo, líquido, eclipse, cortina, nanquim e pixel. O efeito pode cobrir a página inteira ou ficar dentro de um elemento.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "Na prévia o efeito fica dentro do painel (prop scope). Sem scope, ele usa View Transitions e cobre a página inteira; sem suporte do navegador, a troca é imediata.",
    "O tema é gravado em data-theme, na classe .dark e em color-scheme do alvo. Para ligar no tema do seu app, use apply (síncrono) ou theme + onThemeChange.",
    "Com movimento reduzido não há revelação nem mola: o tema troca na hora. Clique, Enter e Espaço funcionam; o rótulo anuncia o tema de destino.",
  ],
  presets: [
    { name: "Círculo", values: { variant: "circle", size: 40, duration: 0 } },
    { name: "Líquido", values: { variant: "liquid", size: 56, duration: 0 } },
    { name: "Eclipse", values: { variant: "eclipse", size: 40, duration: 0 } },
    { name: "Cortina", values: { variant: "curtain", size: 40, duration: 0 } },
    { name: "Nanquim", values: { variant: "ink", size: 40, duration: 0 } },
    { name: "Pixel", values: { variant: "pixel", size: 40, duration: 0 } },
  ],
  groups: [
    {
      title: "Estilo",
      controls: [
        {
          key: "variant",
          label: "Estilo",
          kind: "select",
          options: [
            { value: "circle", label: "Círculo" },
            { value: "liquid", label: "Líquido" },
            { value: "eclipse", label: "Eclipse" },
            { value: "curtain", label: "Cortina" },
            { value: "ink", label: "Nanquim" },
            { value: "pixel", label: "Pixel" },
          ],
          default: "liquid",
        },
        { key: "size", label: "Tamanho do botão", kind: "range", min: 28, max: 80, step: 2, default: 56 },
        { key: "duration", label: "Duração (ms, 0 = do estilo)", kind: "range", min: 0, max: 2500, step: 50, default: 0 },
      ],
    },
  ],
  props: [
    { name: "variant", type: '"circle" | "liquid" | "eclipse" | "curtain" | "ink" | "pixel"', default: '"circle"', description: "O estilo da troca e do ícone." },
    { name: "theme", type: '"light" | "dark"', default: "—", description: "Tema controlado. Sem ele, o botão lê e escreve o tema do alvo." },
    { name: "onThemeChange", type: "(theme) => void", default: "—", description: "Chamado com o tema novo, no começo da troca (bom para gravar a escolha)." },
    { name: "apply", type: "(theme) => void", default: "—", description: "Como aplicar o tema, uma vez, no fim da animação. Precisa ser síncrono. O padrão grava data-theme, .dark e color-scheme no alvo." },
    { name: "scope", type: '"page" | RefObject<HTMLElement> | HTMLElement', default: '"page"', description: "Onde o efeito acontece. Um elemento mantém tudo dentro dele; o elemento precisa carregar os tokens de tema por conta própria." },
    { name: "duration", type: "number", default: "—", description: "Duração em ms. Padrões: circle 560, liquid 1150, eclipse 1100, curtain 1150, ink 1300, pixel 1000." },
    { name: "size", type: "number", default: "40", description: "Tamanho do botão, em px." },
    { name: "className", type: "string", default: "—", description: "Classe extra no botão." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no botão." },
  ],
};
