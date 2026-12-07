import type { ComponentMeta } from "@/lib/meta";

export const ticketCardMeta: ComponentMeta = {
  slug: "ticket-card",
  name: "Ingresso",
  exportName: "TicketCard",
  category: "Cards",
  description:
    "Ingresso de evento com picote entre o corpo e o canhoto. Arraste o canhoto para destacar: antes do limite ele volta com mola, depois cai e o ingresso fica como usado.",
  preview: "center",
  replay: true,
  usage: { className: "mx-auto" },
  notes: [
    "O canhoto também destaca com clique ou Enter/Espaço quando está com foco, para quem não usa arrasto.",
    "O código de barras é desenhado em SVG a partir de `code`: o mesmo texto gera sempre o mesmo desenho.",
    "Com movimento reduzido o canhoto apenas some, sem queda. Use onTear para reagir ao destaque.",
  ],
  presets: [
    { name: "Jazz", values: { event: "Noite de Jazz no Pátio", date: "sáb, 14 jun", time: "20h30", venue: "Teatro do Pátio, São Paulo", seat: "B-14", code: "LM-48213-0614", accent: "#c8502d", tone: "light" } },
    { name: "Cinema", values: { event: "Sessão da Meia-Noite", date: "sex, 20 jun", time: "23h59", venue: "Cine Rio Branco", seat: "F-07", code: "CN-90211-0620", accent: "#e0a43a", tone: "dark" } },
    { name: "Festival", values: { event: "Festival Maré Alta", date: "dom, 29 jun", time: "14h00", venue: "Parque da Orla, Recife", seat: "Pista", code: "FM-77120-0629", accent: "#2b7a6f", tone: "light" } },
  ],
  groups: [
    {
      title: "Evento",
      controls: [
        { key: "event", label: "Evento", kind: "text", default: "Noite de Jazz no Pátio" },
        { key: "date", label: "Data", kind: "text", default: "sáb, 14 jun" },
        { key: "time", label: "Horário", kind: "text", default: "20h30" },
        { key: "venue", label: "Local", kind: "text", default: "Teatro do Pátio, São Paulo" },
        { key: "seat", label: "Lugar", kind: "text", default: "B-14" },
        { key: "code", label: "Código", kind: "text", default: "LM-48213-0614" },
      ],
    },
    {
      title: "Aparência",
      controls: [
        { key: "accent", label: "Destaque", kind: "color", default: "#c8502d" },
        {
          key: "tone",
          label: "Superfície",
          kind: "select",
          options: [
            { value: "light", label: "Clara" },
            { value: "dark", label: "Escura" },
          ],
          default: "light",
        },
      ],
    },
  ],
  props: [
    { name: "event", type: "string", default: '"Noite de Jazz no Pátio"', description: "Nome do evento." },
    { name: "date", type: "string", default: '"sáb, 14 jun"', description: "Data, já formatada." },
    { name: "time", type: "string", default: '"20h30"', description: "Horário, já formatado." },
    { name: "venue", type: "string", default: '"Teatro do Pátio, São Paulo"', description: "Local do evento." },
    { name: "seat", type: "string", default: '"B-14"', description: "Lugar ou setor, em destaque no canhoto." },
    { name: "code", type: "string", default: '"LM-48213-0614"', description: "Código do ingresso. Gera o código de barras." },
    { name: "accent", type: "string", default: '"#c8502d"', description: "Cor do lugar e do carimbo." },
    { name: "tone", type: '"light" | "dark"', default: '"light"', description: "Superfície clara ou escura do ingresso." },
    { name: "onTear", type: "() => void", default: "—", description: "Chamado uma vez quando o canhoto é destacado." },
    { name: "className", type: "string", default: "—", description: "Classes do wrapper (largura padrão: 280px)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilos do wrapper." },
  ],
};
