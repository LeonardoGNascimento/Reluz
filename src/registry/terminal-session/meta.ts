import type { ComponentMeta } from "@/lib/meta";

export const terminalSessionMeta: ComponentMeta = {
  slug: "terminal-session",
  name: "Sessão de terminal",
  exportName: "TerminalSession",
  category: "IA",
  description:
    "Janela de terminal que digita um comando e revela, linha por linha, o que o agente fez: passos em cinza, itens concluídos com ✓ e uma pergunta final com cursor piscando.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "Só começa a digitar quando entra na tela. Com movimento reduzido, mostra tudo de uma vez e o cursor não pisca.",
    "Passe lines com a sua própria saída: cada item tem kind (step, done ou ask), text e note opcional. Para leitores de tela, o conteúdo inteiro vai no aria-label.",
    "A janela tem superfície própria (tone claro ou escuro), então fica boa sobre qualquer fundo. A altura é reservada desde o início, sem pulo de layout.",
  ],
  presets: [
    { name: "Claro", values: { tone: "light" } },
    { name: "Escuro", values: { tone: "dark" } },
  ],
  groups: [
    {
      title: "Conteúdo",
      controls: [
        { key: "title", label: "Título", kind: "text", default: "~/forky" },
        { key: "command", label: "Comando", kind: "text", default: 'claude "conserta o teste de login"' },
        {
          key: "tone",
          label: "Tema da janela",
          kind: "select",
          options: [
            { value: "light", label: "Claro" },
            { value: "dark", label: "Escuro" },
          ],
          default: "light",
        },
      ],
    },
    {
      title: "Ritmo",
      controls: [
        { key: "typingSpeed", label: "Digitação (car/s)", kind: "range", min: 8, max: 80, step: 1, default: 28 },
        { key: "lineDelay", label: "Pausa entre linhas (ms)", kind: "range", min: 200, max: 1500, step: 50, default: 650 },
        { key: "loop", label: "Repetir sozinho", kind: "toggle", default: false },
      ],
    },
  ],
  props: [
    { name: "title", type: "string", default: '"~/forky"', description: "Texto da barra de título." },
    { name: "command", type: "string", default: '"claude \\"conserta o teste de login\\""', description: "Comando digitado no início, depois do \"$\"." },
    { name: "lines", type: "TerminalLine[]", default: "5 linhas de exemplo", description: "Saída: { kind: \"step\" | \"done\" | \"ask\", text, note? }." },
    { name: "tone", type: '"light" | "dark"', default: '"light"', description: "Superfície da janela." },
    { name: "typingSpeed", type: "number", default: "28", description: "Caracteres digitados por segundo." },
    { name: "lineDelay", type: "number", default: "650", description: "Pausa entre linhas de saída, em ms." },
    { name: "loop", type: "boolean", default: "false", description: "Recomeça depois de uma pausa." },
    { name: "onDone", type: "() => void", default: "-", description: "Chamado quando a última linha aparece." },
    { name: "className / style", type: "string / CSSProperties", default: "-", description: "Aplicados na janela. Largura máxima padrão de 480px." },
  ],
};
