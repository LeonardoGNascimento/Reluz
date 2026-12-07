import type { ComponentMeta } from "@/lib/meta";

export const odometerOtpMeta: ComponentMeta = {
  slug: "odometer-otp",
  name: "Código em contador",
  exportName: "OdometerOtp",
  category: "Controles",
  description:
    "Campo de código de verificação em blocos: cada dígito sobe para o lugar como num contador, uma onda de cor marca a conferência, errar devolve tudo para zero e acertar vira check.",
  preview: "center",
  replay: true,
  usage: {},
  notes: [
    "Um <input> real e invisível recebe o foco, o teclado, a colagem e o preenchimento automático de SMS (autocomplete=one-time-code); aceita só dígitos e funciona dentro de um <form> com `name`.",
    "Controlado (`value` + `onChange`) ou não (`defaultValue`). `verify` pode ser assíncrona: a onda gira até a resposta chegar, por pelo menos `checkTime`.",
    "Com `ref` dá para digitar, limpar e focar de fora. Movimento reduzido troca as animações por mudanças instantâneas; erro e sucesso também são anunciados em texto.",
  ],
  presets: [
    { name: "3 + 3", values: { length: "6", groupSize: "3" } },
    { name: "2 + 2 + 2", values: { length: "6", groupSize: "2" } },
    { name: "Quatro dígitos", values: { length: "4", groupSize: "2" } },
    { name: "Bloco único", values: { length: "6", groupSize: "6" } },
  ],
  groups: [
    {
      title: "Demonstração",
      controls: [
        { key: "auto", label: "Demonstração automática", kind: "toggle", default: true },
        { key: "expected", label: "Código certo", kind: "text", default: "482916" },
      ],
    },
    {
      title: "Layout",
      controls: [
        {
          key: "length",
          label: "Dígitos",
          kind: "select",
          default: "6",
          options: [
            { value: "4", label: "4" },
            { value: "6", label: "6" },
            { value: "8", label: "8" },
          ],
        },
        {
          key: "groupSize",
          label: "Blocos",
          kind: "select",
          default: "3",
          options: [
            { value: "2", label: "2 por bloco" },
            { value: "3", label: "3 por bloco" },
            { value: "4", label: "4 por bloco" },
            { value: "8", label: "Bloco único" },
          ],
        },
        { key: "size", label: "Tamanho dos dígitos", kind: "range", min: 28, max: 64, step: 1, default: 48 },
        {
          key: "theme",
          label: "Tema",
          kind: "select",
          default: "auto",
          options: [
            { value: "auto", label: "Seguir o site" },
            { value: "light", label: "Claro" },
            { value: "dark", label: "Escuro" },
          ],
        },
      ],
    },
    {
      title: "Cores",
      controls: [
        { key: "accent", label: "Cor do anel", kind: "color", default: "#5bb8f2" },
        { key: "success", label: "Cor do sucesso", kind: "color", default: "#47bcfe" },
        { key: "danger", label: "Cor do erro", kind: "color", default: "#e5383b" },
      ],
    },
    {
      title: "Textos",
      controls: [
        { key: "title", label: "Título", kind: "text", default: "Digite seu código" },
        { key: "errorLabel", label: "Texto do erro", kind: "text", default: "Código incorreto" },
      ],
    },
    {
      title: "Tempos",
      controls: [
        { key: "checkTime", label: "Conferência (ms)", kind: "range", min: 300, max: 3000, step: 50, default: 1100 },
        { key: "errorTime", label: "Erro na tela (ms)", kind: "range", min: 300, max: 3000, step: 50, default: 1000 },
      ],
    },
  ],
  props: [
    { name: "verify", type: "(code: string) => boolean | Promise<boolean>", default: "—", description: "Confere o código. Devolva (ou resolva) true para aceitar; enquanto isso os dígitos ondulam." },
    { name: "expected", type: "string", default: "—", description: "Código certo fixo, para demonstração. Sem ele e sem verify, qualquer código passa." },
    { name: "length", type: "number", default: "6", description: "Quantidade de dígitos." },
    { name: "groupSize", type: "number", default: "3", description: "Dígitos por bloco: 3 dá dois blocos de três, 2 dá três blocos, 6 junta tudo." },
    { name: "checkTime", type: "number", default: "1100", description: "Tempo mínimo da onda de conferência, em ms." },
    { name: "errorTime", type: "number", default: "1000", description: "Quanto tempo o aviso de erro fica aberto antes de o anel voltar, em ms." },
    { name: "accent", type: "string", default: '"#5bb8f2"', description: "Cor do anel que segue o bloco da vez e do link de reenviar." },
    { name: "success", type: "string", default: '"#47bcfe"', description: "Cor do check; o bloco confirmado usa a mesma cor, clareada." },
    { name: "danger", type: "string", default: '"#e5383b"', description: "Cor do texto de erro; o aviso usa a mesma cor, clareada." },
    { name: "size", type: "number", default: "48", description: "Tamanho dos dígitos em px; os blocos acompanham." },
    { name: "theme", type: '"light" | "dark" | "auto"', default: '"auto"', description: "Cores para fundo claro ou escuro. auto segue a classe `dark` do documento." },
    { name: "title / description", type: "ReactNode", default: "—", description: "Título e texto acima do campo. Quebras de linha no texto são mantidas." },
    { name: "errorLabel / resendPrompt / resendLabel", type: "string", default: "—", description: "Textos do aviso de erro e da linha de reenviar. resendLabel vazio esconde a linha." },
    { name: "icon", type: "ReactNode", default: "avião de papel", description: "Ícone acima do título. null esconde." },
    { name: "value / defaultValue", type: "string", default: "—", description: "Valor controlado ou inicial (só dígitos)." },
    { name: "name / disabled / autoFocus", type: "string / boolean", default: "—", description: "Atributos do campo, para uso em formulários." },
    { name: "onChange / onSuccess / onError", type: "(code: string) => void", default: "—", description: "A cada dígito, quando o código é aceito e quando é recusado." },
    { name: "onResend", type: "() => void", default: "—", description: "Ao tocar em Reenviar; o campo volta para os zeros." },
    { name: "ref", type: "{ type, clear, focus }", default: "—", description: "Digitar, limpar e focar de fora." },
  ],
};
