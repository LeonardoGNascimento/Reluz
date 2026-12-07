import type { ComponentMeta } from "@/lib/meta";

export const agentNetworkMeta: ComponentMeta = {
  slug: "agent-network",
  name: "Rede de agentes",
  exportName: "AgentNetwork",
  category: "IA",
  description:
    "Uma rede de agentes que cresce: chegam com um pulinho, se ligam por linhas pontilhadas, trocam mensagens e falam em balões.",
  preview: "center",
  replay: true,
  usage: { className: "w-full max-w-[640px]" },
  notes: [
    "O mesmo seed desenha sempre a mesma rede; mude count e seed para variar o desenho.",
    "Pausa quando sai da tela. Com movimento reduzido, a rede aparece pronta e sem pontos viajando.",
    "Passe ringColor com a cor do fundo para o anel dos selos se misturar ao palco.",
  ],
  presets: [],
  groups: [
    {
      title: "Rede",
      controls: [
        { key: "count", label: "Agentes", kind: "range", min: 6, max: 90, step: 1, default: 34 },
        { key: "seed", label: "Semente", kind: "range", min: 1, max: 99, step: 1, default: 7 },
        { key: "pace", label: "Chegada (ms)", kind: "range", min: 40, max: 400, step: 10, default: 130 },
      ],
    },
  ],
  props: [
    { name: "count", type: "number", default: "34", description: "Quantos agentes a rede chega a ter, contando o do centro." },
    { name: "seed", type: "number", default: "7", description: "Muda o desenho; o mesmo número desenha a mesma rede." },
    { name: "pace", type: "number", default: "130", description: "Milissegundos entre um agente chegar e o próximo." },
    { name: "lines", type: "string[]", default: "—", description: "Falas que aparecem em balões, uma a cada 3,2 s." },
    { name: "names", type: "string[]", default: "—", description: "Nomes dos primeiros agentes, na ordem de chegada." },
    { name: "hubLabel", type: "string", default: '"reluz"', description: "Nome do agente do centro." },
    { name: "ringColor", type: "string", default: "var(--subtle)", description: "Cor do anel dos selos, igual à do fundo." },
    { name: "className", type: "string", default: "—", description: "Classes do contêiner. A largura define o tamanho dos agentes; o padrão é no máximo 640 px, centralizado." },
  ],
};
