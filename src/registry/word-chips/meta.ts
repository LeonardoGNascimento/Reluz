import type { ComponentMeta } from "@/lib/meta";

export const wordChipsMeta: ComponentMeta = {
  slug: "word-chips",
  name: "Chips de palavra",
  exportName: "WordChips",
  category: "Texto",
  description:
    "Frase com palavras trocáveis em chips com ícone: a palavra nova entra letra a letra saindo do cinza, o chip estica até ela e o ícone estoura e assenta.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "A troca automática gira um chip por vez, em ordem; clicar em um chip troca só ele. Pausa fora da tela e com a aba oculta.",
    "Cada chip é um botão com aria-label \"palavra: trocar\". Com movimento reduzido a troca é direta, sem letras nem estouro do ícone.",
    "As palavras e ícones vêm de parts: cada trecho tem o texto antes e a lista de { word, icon }, onde icon é qualquer ReactNode.",
  ],
  presets: [
    { name: "Padrão", values: { title: "Reluz", interval: 1700 } },
    { name: "Lento", values: { title: "Reluz", interval: 3200 } },
    { name: "Manual", values: { title: "Reluz", interval: 0 } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [{ key: "title", label: "Selo", kind: "text", default: "Reluz" }],
    },
    {
      title: "Movimento",
      controls: [{ key: "interval", label: "Troca automática (ms)", kind: "range", min: 0, max: 5000, step: 100, default: 1700 }],
    },
  ],
  props: [
    { name: "title", type: "string", default: '"Reluz"', description: "Texto do selo de cima." },
    { name: "parts", type: "{ before: string; slot: { word: string; icon: ReactNode }[] }[]", default: "frase de exemplo", description: "Trechos da frase: o texto antes e as palavras que o chip alterna." },
    { name: "after", type: "string", default: '"."', description: "Fim da frase." },
    { name: "interval", type: "number", default: "1700", description: "Intervalo da troca automática, em ms. 0 desliga; o clique sempre troca." },
    { name: "className", type: "string", default: "—", description: "Classe do contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do contêiner." },
  ],
};
