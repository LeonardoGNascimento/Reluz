import type { ComponentMeta } from "@/lib/meta";

export const grooveButtonMeta: ComponentMeta = {
  slug: "groove-button",
  name: "Botão de trilho",
  exportName: "GrooveButton",
  category: "Botões",
  description:
    "Pílula de metal com um trilho cavado e um botão azul aceso: no hover o botão corre até o fim com mola, puxando um preenchimento branco que revela o segundo texto, e o ponto vira seta.",
  preview: "fill",
  usage: { className: "" },
  notes: [
    "O estado abre no hover e no foco de teclado (Tab) e fecha ao sair. No toque, abre ao encostar e fecha sozinho logo depois de soltar.",
    "Toda a geometria é proporcional à altura (`size`): o botão cresce e encolhe inteiro, sem mudar de forma. O nome acessível é o `label`.",
    "Com movimento reduzido, o botão azul salta direto para o fim, sem mola. Use `progress` para fixar o estado em pôster ou captura.",
  ],
  presets: [
    { name: "Convite", values: { label: "Começar agora", activeLabel: "Bora crescer!", size: 96 } },
    { name: "Envio", values: { label: "Enviar proposta", activeLabel: "Vamos lá!", size: 96 } },
    { name: "Pequeno", values: { label: "Entrar", activeLabel: "Pode vir", size: 64 } },
  ],
  groups: [
    {
      title: "Texto",
      controls: [
        { key: "label", label: "Texto", kind: "text", default: "Começar agora" },
        { key: "activeLabel", label: "Texto no hover", kind: "text", default: "Bora crescer!" },
      ],
    },
    {
      title: "Tamanho",
      controls: [{ key: "size", label: "Altura", kind: "range", min: 48, max: 140, step: 1, default: 96 }],
    },
  ],
  props: [
    { name: "label", type: "string", default: '"Começar agora"', description: "Texto em repouso, branco sobre o metal." },
    { name: "activeLabel", type: "string", default: '"Bora crescer!"', description: "Texto que o preenchimento branco revela no hover ou no foco." },
    { name: "size", type: "number", default: "96", description: "Altura da pílula em px; a largura é 3,24 vezes a altura." },
    { name: "progress", type: "number", default: "—", description: "Fixa o estado (0 repouso, 1 aberto) e ignora hover e foco. Para pôster ou captura." },
    { name: "...button", type: "ButtonHTMLAttributes", default: "—", description: "Os atributos do <button>: onClick, disabled, aria-*, className, style." },
  ],
};
