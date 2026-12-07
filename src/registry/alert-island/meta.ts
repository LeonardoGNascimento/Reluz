import type { ComponentMeta } from "@/lib/meta";

export const alertIslandMeta: ComponentMeta = {
  slug: "alert-island",
  name: "Ilha de alerta",
  exportName: "AlertIsland",
  category: "Micro-interações",
  description:
    "A ilha do topo do celular contando um alerta: a pílula se divide como gota, a ponta vira o avatar e volta acesa, abre com a mensagem, pede a ação, trabalha, confirma e se desfaz de novo.",
  preview: "center",
  replay: true,
  usage: { className: "" },
  notes: [
    "Na prévia a ilha fica dentro do palco. Em uso real, ligue fixed para prendê-la ao topo da janela (a moldura do celular some nesse modo).",
    "O texto de cada etapa fica no DOM dentro de uma região role=status com aria-live educado, então leitores de tela acompanham a sequência. Com movimento reduzido as mudanças de forma são imediatas e o brilho não pulsa.",
    "Um clique na ilha reinicia a sequência. Com loop desligado ela termina na frase final, aberta.",
  ],
  presets: [],
  groups: [
    {
      title: "Textos",
      controls: [
        { key: "alert", label: "Alerta", kind: "text", default: "Negócio em risco!" },
        { key: "action", label: "Ação", kind: "text", default: "Responder" },
        { key: "actionHint", label: "Detalhe da ação", kind: "text", default: "Rascunho pronto" },
        { key: "summary", label: "Resumo", kind: "text", default: "ações concluídas" },
        { key: "count", label: "Número no selo", kind: "range", min: 1, max: 99, step: 1, default: 4 },
        { key: "done", label: "Frase final", kind: "text", default: "Tudo pronto!" },
      ],
    },
    {
      title: "Aparência",
      controls: [
        { key: "frame", label: "Moldura do celular", kind: "toggle", default: true },
        { key: "loop", label: "Repetir sem parar", kind: "toggle", default: true },
      ],
    },
  ],
  props: [
    { name: "alert", type: "string", default: '"Negócio em risco!"', description: "A mensagem do alerta, quando a ilha abre." },
    { name: "action", type: "string", default: '"Responder"', description: "A ação sugerida." },
    { name: "actionHint", type: "string", default: '"Rascunho pronto"', description: "O detalhe da ação, em cinza ao lado dela." },
    { name: "summary", type: "string", default: '"ações concluídas"', description: "O resumo do que foi feito, depois do número." },
    { name: "count", type: "number", default: "4", description: "O número no selo verde e no resumo." },
    { name: "done", type: "string", default: '"Tudo pronto!"', description: "A frase final, com os ícones dos apps." },
    { name: "apps", type: "ReactNode[]", default: "3 ícones próprios", description: "Ícones de 20px mostrados antes da frase final." },
    { name: "frame", type: "boolean", default: "true", description: "Mostra o topo do celular em volta da ilha." },
    { name: "loop", type: "boolean", default: "true", description: "Repete a sequência sem parar. Desligado, ela termina na frase final." },
    { name: "fixed", type: "boolean", default: "false", description: "Prende a ilha ao topo da janela. Desligado, ela fica onde o componente está." },
    { name: "className", type: "string", default: "—", description: "Classe extra no contêiner." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no contêiner." },
  ],
};
