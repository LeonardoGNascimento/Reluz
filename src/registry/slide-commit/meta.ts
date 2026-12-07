import type { ComponentMeta } from "@/lib/meta";

export const slideCommitMeta: ComponentMeta = {
  slug: "slide-commit",
  name: "Deslizar para confirmar",
  exportName: "SlideCommit",
  category: "Botões",
  description:
    "Controle de arrastar para confirmar: a alça se desdobra pela trilha conforme você desliza, espera a resposta com um spinner e fecha em sucesso ou em erro. Se soltar antes do fim, volta com mola e bate na parede.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "Funciona com ponteiro e teclado: setas movem a alça de 10 em 10%, End confirma e Home volta ao início. O resultado é anunciado por aria-live.",
    "Só confirma ao soltar com a alça no fim do percurso. Devolva uma promise em onConfirm para mostrar o spinner: resolver abre a pílula de concluído, rejeitar treme o trilho e devolve a alça.",
    "Com movimento reduzido não há mola, tremida nem mergulho: os estados trocam direto e o spinner passa a pulsar.",
    "A prévia usa o parâmetro extra outcome (instantâneo, sucesso ou erro) só para demonstrar os três caminhos; ele não existe no componente.",
  ],
  presets: [
    { name: "Pagamento", values: { label: "Deslize para pagar", doneLabel: "Pago", errorLabel: "Pagamento falhou", trackColor: "#262626", handleColor: "#f5f5f5", successColor: "#22c55e", dangerColor: "#e5484d" } },
    { name: "Enviar", values: { label: "Deslize para enviar", doneLabel: "Enviado", errorLabel: "Falha no envio", trackColor: "#1f2a44", handleColor: "#e8eefc", successColor: "#7dd3a8", dangerColor: "#f0736f" } },
    { name: "Claro", values: { label: "Deslize para confirmar", doneLabel: "Confirmado", errorLabel: "Não foi possível", trackColor: "#e4e2dc", handleColor: "#18181a", successColor: "#2f9e5b", dangerColor: "#d6453d" } },
  ],
  groups: [
    {
      title: "Cores",
      controls: [
        { key: "trackColor", label: "Trilho", kind: "color", default: "#262626" },
        { key: "handleColor", label: "Alça", kind: "color", default: "#f5f5f5" },
        { key: "successColor", label: "Sucesso", kind: "color", default: "#22c55e" },
        { key: "dangerColor", label: "Perigo", kind: "color", default: "#e5484d" },
      ],
    },
    {
      title: "Forma",
      controls: [
        { key: "width", label: "Largura", kind: "range", min: 200, max: 360, step: 4, default: 280 },
        { key: "height", label: "Altura", kind: "range", min: 44, max: 80, step: 2, default: 56 },
        { key: "radius", label: "Raio", kind: "range", min: 8, max: 40, step: 1, default: 28 },
      ],
    },
    {
      title: "Movimento",
      controls: [
        { key: "speed", label: "Velocidade", kind: "range", min: 20, max: 90, step: 1, default: 50 },
        { key: "returnBounce", label: "Quique de retorno", kind: "range", min: 0, max: 0.6, step: 0.01, default: 0.38 },
        { key: "landingDip", label: "Mergulho no pouso", kind: "range", min: 0, max: 0.06, step: 0.002, default: 0.026 },
        { key: "holdMs", label: "Segurar (ms)", kind: "range", min: 0, max: 4000, step: 100, default: 1500 },
        { key: "disabled", label: "Desativado", kind: "toggle", default: false },
      ],
    },
    {
      title: "Resultado do exemplo",
      controls: [
        {
          key: "outcome",
          label: "Ao confirmar",
          kind: "select",
          options: [
            { value: "instant", label: "Confirmar na hora" },
            { value: "success", label: "Promise resolve" },
            { value: "error", label: "Promise rejeita" },
          ],
          default: "instant",
        },
      ],
    },
    {
      title: "Textos",
      controls: [
        { key: "label", label: "Instrução", kind: "text", default: "Deslize para pagar" },
        { key: "doneLabel", label: "Concluído", kind: "text", default: "Pago" },
        { key: "errorLabel", label: "Erro", kind: "text", default: "Pagamento falhou" },
      ],
    },
  ],
  props: [
    { name: "label", type: "ReactNode", default: '"Deslize para pagar"', description: "Instrução centralizada na pílula; apaga conforme a alça avança." },
    { name: "doneLabel", type: "ReactNode", default: '"Pago"', description: "Texto ao lado da marca depois de confirmado." },
    { name: "errorLabel", type: "ReactNode", default: '"Pagamento falhou"', description: "Substitui a instrução, na cor de perigo, depois de uma promise rejeitada." },
    { name: "onConfirm", type: "() => void | Promise<unknown>", default: "—", description: "Chamado ao soltar a alça no fim. Devolva uma promise para exibir o spinner: ao resolver a pílula se abre, ao rejeitar a alça volta com mola." },
    { name: "onDone", type: "() => void", default: "—", description: "Chamado quando a pílula de concluído termina de abrir." },
    { name: "onError", type: "(reason: unknown) => void", default: "—", description: "Chamado com o motivo da rejeição. Sem ele, o erro é engolido." },
    { name: "trackColor", type: "string", default: '"#262626"', description: "Cor do trilho atrás da alça." },
    { name: "handleColor", type: "string", default: '"#f5f5f5"', description: "Cor da alça e do chão que ela pinta; a seta escolhe preto ou branco para contrastar." },
    { name: "successColor", type: "string", default: '"#22c55e"', description: "Preenchimento da pílula de concluído." },
    { name: "dangerColor", type: "string", default: '"#e5484d"', description: "Cor da alça e do texto depois de uma rejeição." },
    { name: "width", type: "number", default: "280", description: "Largura do trilho em px; o percurso escala junto." },
    { name: "height", type: "number", default: "56", description: "Altura do trilho em px; a alça é 8px menor." },
    { name: "radius", type: "number", default: "28", description: "Raio dos cantos do trilho; a alça usa 4px a menos para os dois ficarem concêntricos." },
    { name: "speed", type: "number", default: "50", description: "Rapidez do desdobramento e do retorno depois de soltar." },
    { name: "returnBounce", type: "number", default: "0.38", description: "Energia que sobra quando a alça bate na parede ao voltar: 0 é seco, 0,38 usa todo o achatamento de 8%." },
    { name: "landingDip", type: "number", default: "0.026", description: "Quanto o trilho afunda quando a pílula de concluído pousa. 0 remove." },
    { name: "holdMs", type: "number", default: "1500", description: "Quanto tempo a pílula de concluído (ou o erro) fica antes de fechar. 0 mantém até remontar." },
    { name: "disabled", type: "boolean", default: "false", description: "Esmaece o controle e ignora a entrada." },
    { name: "icon", type: "ReactNode", default: "—", description: "Substitui a seta da alça." },
    { name: "className", type: "string", default: "—", description: "Classes extras no contêiner." },
  ],
};
