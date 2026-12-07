import type { ComponentMeta } from "@/lib/meta";

export const uploadPillMeta: ComponentMeta = {
  slug: "upload-pill",
  name: "Pílula de envio",
  exportName: "UploadPill",
  category: "Botões",
  description:
    "Envia um arquivo numa pílula: ela incha quando o arquivo chega, vira um anel com a porcentagem e fecha num check verde. Dá para cancelar durante o envio.",
  preview: "center",
  usage: { className: "" },
  notes: [
    "Sem a prop upload o envio é simulado. Para enviar de verdade, passe upload(file, progress) e chame progress(0 a 1) enquanto sobe; se a promessa rejeitar, a pílula volta ao início.",
    "Funciona com clique, toque, Enter/Espaço e arraste. Escape ou o botão de fechar cancelam. O progresso é anunciado pelo aria-label.",
    "Herda a cor do texto (currentColor); o check usa verde fixo. Com movimento reduzido, a pílula muda de forma sem animar.",
  ],
  presets: [],
  groups: [
    {
      title: "Textos",
      controls: [
        { key: "label", label: "Rótulo", kind: "text", default: "Solte um arquivo ou toque" },
        { key: "dragLabel", label: "Ao arrastar", kind: "text", default: "Pode soltar" },
      ],
    },
    {
      title: "Comportamento",
      controls: [{ key: "disabled", label: "Desativado", kind: "toggle", default: false }],
    },
  ],
  props: [
    { name: "upload", type: "(file: File, progress: (value: number) => void) => Promise<void>", default: "—", description: "Envio de verdade: chame progress(0 a 1) enquanto sobe. Sem ele, o envio é simulado." },
    { name: "accept", type: "string", default: "—", description: "Tipos aceitos, como no atributo accept do input (ex.: image/*,.pdf)." },
    { name: "label", type: "string", default: '"Solte um arquivo ou toque"', description: "Texto em repouso." },
    { name: "dragLabel", type: "string", default: '"Pode soltar"', description: "Texto enquanto um arquivo está sobre a pílula." },
    { name: "onDone", type: "(file: File) => void", default: "—", description: "Chamado quando termina de enviar." },
    { name: "disabled", type: "boolean", default: "false", description: "Desativa a interação." },
    { name: "className", type: "string", default: "—", description: "Classes extras na pílula (cor do texto, tamanho)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra na pílula." },
  ],
};
