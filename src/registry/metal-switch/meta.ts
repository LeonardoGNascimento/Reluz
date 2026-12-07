import type { ComponentMeta } from "@/lib/meta";

export const metalSwitchMeta: ComponentMeta = {
  slug: "metal-switch",
  name: "Interruptor de metal",
  exportName: "MetalSwitch",
  category: "Controles",
  description:
    "Interruptor cujo pino é uma gota de metal líquido: a frente dispara, a cauda vem atrás, a gota estica pelo trilho, achata na parede e balança até assentar. Dá para clicar ou arrastar o pino.",
  preview: "center",
  usage: {},
  notes: [
    "É um <button role=\"switch\"> de verdade: foco visível, Espaço/Enter alternam, setas ligam e desligam. Com `name` entra no envio de um <form> (campo oculto enviado só quando ligado).",
    "Controlado (`checked` + `onCheckedChange`) ou não (`defaultChecked`). O pino é desenhado em WebGL só enquanto se move; sem WebGL, cai num pino em CSS com mola.",
    "Movimento reduzido troca a física por um deslize sem esticar. O tema do trilho vem de `color-scheme`.",
  ],
  presets: [
    { name: "Padrão", values: { size: 34, goo: 1 } },
    { name: "Gota mole", values: { size: 40, goo: 1.5 } },
    { name: "Pino firme", values: { size: 30, goo: 0 } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "label", label: "Texto", kind: "text", default: "Notificações" },
        { key: "description", label: "Apoio", kind: "text", default: "Avisar quando sair componente novo" },
      ],
    },
    {
      title: "Forma",
      controls: [
        { key: "size", label: "Altura do trilho", kind: "range", min: 24, max: 56, step: 1, default: 34 },
        { key: "goo", label: "Quanto estica", kind: "range", min: 0, max: 1.5, step: 0.05, default: 1 },
        { key: "disabled", label: "Desativado", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "checked", type: "boolean", default: "—", description: "Estado controlado." },
    { name: "defaultChecked", type: "boolean", default: "false", description: "Estado inicial no modo não controlado." },
    { name: "onCheckedChange", type: "(checked: boolean) => void", default: "—", description: "Chamado ao trocar por clique, arrasto ou teclado." },
    { name: "label", type: "ReactNode", default: "—", description: "Texto ao lado do interruptor; clicar nele também alterna." },
    { name: "description", type: "ReactNode", default: "—", description: "Linha de apoio, menor, abaixo do texto." },
    { name: "size", type: "number", default: "34", description: "Altura do trilho em px; a largura acompanha." },
    { name: "goo", type: "number", default: "1", description: "O quanto a gota estica (0 a 1,5). Com 0 o pino anda sem deformar." },
    { name: "name", type: "string", default: "—", description: "Nome do campo para uso dentro de um <form>." },
    { name: "value", type: "string", default: "\"on\"", description: "Valor enviado quando ligado." },
    { name: "disabled", type: "boolean", default: "false", description: "Desativa o interruptor." },
    { name: "aria-label", type: "string", default: "—", description: "Nome acessível quando não há `label` visível." },
    { name: "className", type: "string", default: "—", description: "Classes do container." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo do container." },
  ],
};
