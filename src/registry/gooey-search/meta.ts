import type { ComponentMeta } from "@/lib/meta";

export const gooeySearchMeta: ComponentMeta = {
  slug: "gooey-search",
  name: "Busca líquida",
  exportName: "GooeySearch",
  category: "Botões",
  description:
    "Botão de busca líquido: ao clicar, o círculo escorre, vira um campo e se funde com a pílula de resultados. A lupa vira uma flor de quatro laços e o texto de espera rola sozinho.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "O efeito líquido é um filtro SVG (desfoque + limiar de alfa) aplicado só às formas de fundo; texto, campo e botões ficam nítidos por cima.",
    "Uma única mola dirige a abertura: largura do campo, posição da pílula e a fusão das formas andam juntas. Ao passar o mouse, uma gota sai do círculo em direção à pílula.",
    "Esc fecha e limpa; clicar fora fecha se o campo estiver vazio; Enter chama onSubmit. Com movimento reduzido, abre sem mola e a flor não gira.",
  ],
  presets: [
    { name: "Escura", values: { tone: "dark", auto: false } },
    { name: "Clara", values: { tone: "light", auto: false } },
    { name: "Automática", values: { tone: "dark", auto: true } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "count", label: "Resultados", kind: "text", default: "16" },
        { key: "resultsLabel", label: "Rótulo", kind: "text", default: "resultados" },
        { key: "filter", label: "Filtro ativo", kind: "text", default: "Tênis" },
      ],
    },
    {
      title: "Aparência",
      controls: [
        { key: "size", label: "Altura", kind: "range", min: 32, max: 64, step: 1, default: 44 },
        {
          key: "tone",
          label: "Tom",
          kind: "select",
          options: [
            { value: "dark", label: "Escuro" },
            { value: "light", label: "Claro" },
          ],
          default: "dark",
        },
        { key: "auto", label: "Repetir sozinho", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "size", type: "number", default: "44", description: "Altura da barra em px; tudo escala junto." },
    { name: "count", type: "number | string", default: "16", description: "Número da pílula de resultados." },
    { name: "resultsLabel", type: "string", default: '"resultados"', description: "Rótulo depois do número." },
    { name: "filter", type: "string", default: '"Tênis"', description: "Filtro ativo, depois do separador. Vazio esconde o separador." },
    { name: "placeholders", type: "string[]", default: '["Buscar...", "Digite algo...", "Ache qualquer coisa..."]', description: "Textos de espera que rolam enquanto o campo está vazio." },
    { name: "tone", type: '"dark" | "light"', default: '"dark"', description: "Barra escura para fundo claro, ou clara para fundo escuro." },
    { name: "auto", type: "boolean", default: "false", description: "Repete sozinho: passa o mouse, abre, digita e fecha." },
    { name: "defaultOpen", type: "boolean", default: "false", description: "Começa aberta." },
    { name: "onQueryChange", type: "(q: string) => void", default: "—", description: "Chamado a cada tecla com o texto da busca." },
    { name: "onSubmit", type: "(q: string) => void", default: "—", description: "Chamado no Enter." },
  ],
};
