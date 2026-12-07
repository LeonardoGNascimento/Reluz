import type { ComponentMeta } from "@/lib/meta";

export const showcasePointerMeta: ComponentMeta = {
  slug: "showcase-pointer",
  name: "Cursores em cena",
  exportName: "ShowcasePointer",
  category: "Cursor",
  description:
    "Cursores com nome e cor que se movem como colegas de equipe: passam o mouse, clicam, arrastam, selecionam e digitam sobre o seu conteúdo, cada um com o seu roteiro.",
  preview: "fill",
  replay: true,
  usage: {
    className: "h-[420px] w-full",
    children:
      '<button id="publicar" type="button">Publicar</button>\n{/* cursors={[{ id: "a", name: "Mara", color: "#f24e9c",\n     script: [{ action: "click", target: "#publicar" }] }]} */}',
  },
  notes: [
    "Cada cursor tem um roteiro (script) de passos: enter, leave, move, hover, click, drag, select, marquee, type, say, wait, clear e call. Os roteiros de cursores diferentes rodam ao mesmo tempo.",
    "Cliques são simulados: nenhum evento nativo é disparado. Atualize o seu estado em onCursorPress e volte ao início em onCycle. Hover, clique e foco aparecem como data-cursor-hover, data-cursor-press e data-cursor-focus nos elementos, para você estilizar.",
    "A camada dos cursores nunca recebe o ponteiro, então a pessoa continua usando o conteúdo. Fora da tela ou com playing={false} tudo pausa; com movimento reduzido os cursores pulam direto para o alvo. Pelo ref dá para comandar: ref.current.cursor('id').click('#alvo').",
  ],
  presets: [
    { name: "Padrão", values: { labelAnimation: "fade", speed: 1, idleDrift: 1.5, labelLag: 0.35, trail: 0, curvature: 1, overshoot: 1 } },
    { name: "Mão firme", values: { labelAnimation: "masked-lift", speed: 1, idleDrift: 0, labelLag: 0, trail: 0, curvature: 0.3, overshoot: 0, easing: "smooth" } },
    { name: "Rastro", values: { labelAnimation: "fade", speed: 1.2, idleDrift: 1.5, labelLag: 0.6, trail: 500, trailWidth: 4, curvature: 1.4 } },
    { name: "Apressado", values: { labelAnimation: "roll", speed: 2, idleDrift: 0.5, labelLag: 0.2, trail: 0, curvature: 0.6, overshoot: 1.5 } },
  ],
  groups: [
    {
      title: "Cursores",
      controls: [
        { key: "color1", label: "Cor 1", kind: "color", default: "#0d99ff" },
        { key: "name1", label: "Nome 1", kind: "text", default: "Kubai" },
        { key: "color2", label: "Cor 2", kind: "color", default: "#f24e9c" },
        { key: "name2", label: "Nome 2", kind: "text", default: "Mara" },
        { key: "color3", label: "Cor 3", kind: "color", default: "#14ae5c" },
        { key: "name3", label: "Nome 3", kind: "text", default: "Theo" },
      ],
    },
    {
      title: "Aparência",
      controls: [
        {
          key: "labelAnimation",
          label: "Animação do rótulo",
          kind: "select",
          options: [
            { value: "fade", label: "Esmaecer e escalar" },
            { value: "masked-lift", label: "Subir com máscara" },
            { value: "roll", label: "Rolar letras" },
            { value: "none", label: "Nenhuma" },
          ],
          default: "fade",
        },
        { key: "clickEffect", label: "Efeito do clique", kind: "toggle", default: true },
        { key: "showLabels", label: "Mostrar rótulos", kind: "toggle", default: true },
        { key: "cursorSize", label: "Tamanho do cursor", kind: "range", min: 0.6, max: 1.8, step: 0.05, default: 1 },
        { key: "speed", label: "Velocidade", kind: "range", min: 0.25, max: 3, step: 0.05, default: 1 },
        { key: "idleDrift", label: "Deriva parada (px)", kind: "range", min: 0, max: 6, step: 0.5, default: 1.5 },
        { key: "labelLag", label: "Atraso do rótulo", kind: "range", min: 0, max: 1, step: 0.05, default: 0.35 },
      ],
    },
    {
      title: "Movimento",
      controls: [
        {
          key: "easing",
          label: "Curva",
          kind: "select",
          options: [
            { value: "human", label: "Humana (jerk mínimo)" },
            { value: "smooth", label: "Suave" },
            { value: "snappy", label: "Seca" },
            { value: "linear", label: "Linear" },
          ],
          default: "human",
        },
        { key: "curvature", label: "Curvatura", kind: "range", min: 0, max: 2.5, step: 0.05, default: 1 },
        { key: "overshoot", label: "Passar do ponto", kind: "range", min: 0, max: 3, step: 0.1, default: 1 },
        { key: "reachTime", label: "Tempo até o alvo (ms)", kind: "range", min: 60, max: 800, step: 10, default: 240 },
        { key: "reachScale", label: "Freio pela distância (ms)", kind: "range", min: 0, max: 400, step: 10, default: 150 },
        { key: "maxReach", label: "Maior movimento (ms)", kind: "range", min: 300, max: 3000, step: 50, default: 1500 },
        { key: "landingSpread", label: "Espalhar na queda", kind: "range", min: 0, max: 2, step: 0.05, default: 1 },
        { key: "dragPace", label: "Ritmo do arrasto", kind: "range", min: 0.5, max: 3, step: 0.05, default: 1.45 },
      ],
    },
    {
      title: "Rastro",
      controls: [
        { key: "trail", label: "Rastro do cursor (ms)", kind: "range", min: 0, max: 1200, step: 50, default: 0 },
        { key: "trailWidth", label: "Largura do rastro (px)", kind: "range", min: 1, max: 10, step: 0.5, default: 3 },
      ],
    },
    {
      title: "Ciclo",
      controls: [
        { key: "loop", label: "Repetir", kind: "toggle", default: true },
        { key: "loopDelay", label: "Pausa entre ciclos (ms)", kind: "range", min: 0, max: 4000, step: 100, default: 1400 },
      ],
    },
  ],
  props: [
    { name: "cursors", type: "CursorConfig[]", default: "—", description: "Cada cursor: id, name, color, textColor opcional, start (posição inicial) e script. Os roteiros de cursores diferentes rodam ao mesmo tempo." },
    { name: "script (passos)", type: "CursorStep", default: "—", description: "enter, leave, move, hover, click, drag (from, to), select (target, start, end), marquee (from, to, items), type (target, text), say (text, duration, at), wait, clear e call. Alvos: seletor, elemento, { target, x, y } em frações ou { x, y } em px ou %." },
    { name: "ref", type: "ShowcasePointerHandle", default: "—", description: "cursor(id) devolve moveTo, hover, click, drag, select, marquee, type, say, wait, enter, leave e clear, todos Promises. Também há run(id, passos) e restart()." },
    { name: "labelAnimation", type: "'roll' | 'masked-lift' | 'fade' | 'none'", default: '"fade"', description: "Como o rótulo entra e troca de texto quando o cursor fala. Rolar gira cada letra num tambor; subir com máscara levanta o texto por uma máscara." },
    { name: "speed", type: "number", default: "1", description: "Escala de tempo de movimentos, pausas e digitação. 2 toca os roteiros duas vezes mais rápido." },
    { name: "clickEffect", type: "boolean", default: "true", description: "Aperta a seta e solta um anel na cor do cursor a cada clique simulado. Nenhum clique nativo é disparado." },
    { name: "idleDrift", type: "number", default: "1.5", description: "Balanço suave (px) enquanto o cursor descansa, como uma mão no mouse. Some durante movimentos, arrastos e seleções." },
    { name: "labelLag", type: "number", default: "0.35", description: "Quanto o rótulo se atrasa em relação à seta, numa mola criticamente amortecida. 0 deixa rígido; 1 deixa balançar atrás." },
    { name: "cursorSize", type: "number", default: "1", description: "Escala da seta e do rótulo." },
    { name: "loop", type: "boolean", default: "true", description: "Repete os roteiros quando todos os cursores terminam. Seleções e hover são limpos e onCycle é chamado." },
    { name: "loopDelay", type: "number", default: "1400", description: "Pausa entre ciclos, em ms." },
    { name: "trail", type: "number", default: "0", description: "Duração do rastro atrás de cada seta, na cor dela, em ms. 0 não desenha. O rastro encolhe quando o cursor para." },
    { name: "trailWidth", type: "number", default: "3", description: "Espessura do rastro na ponta mais nova; o resto afina e some." },
    { name: "motion", type: "CursorMotion", default: '{ reachTime: 240, reachScale: 150, maxReach: 1500, curvature: 1, overshoot: 1, easing: "human", landingSpread: 1, dragPace: 1.45 }', description: "Regras do movimento. O que você omitir fica no padrão, que reproduz o jeito original." },
    { name: "playing", type: "boolean", default: "true", description: "Falso congela todos os cursores no lugar. Fora da tela os roteiros também pausam." },
    { name: "showLabels", type: "boolean", default: "true", description: "Mostra as pílulas com os nomes." },
    { name: "onCursorPress", type: "(press: { cursorId, target }) => void", default: "—", description: "Chamado depois de um clique simulado, com o elemento atingido. Use para atualizar o estado da prévia; não dispare ações de produção daqui." },
    { name: "onCycle", type: "() => void", default: "—", description: "Roda antes de cada ciclo, depois de limpar seleções e hover. Volte aqui o que os roteiros mudaram." },
    { name: "height / className / style", type: "number | string / string / CSSProperties", default: "—", description: "Estilo do contêiner. A camada dos cursores nunca recebe o ponteiro: a pessoa continua usando o conteúdo." },
  ],
};
