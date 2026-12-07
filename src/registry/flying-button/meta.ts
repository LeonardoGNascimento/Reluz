import type { ComponentMeta } from "@/lib/meta";

export const flyingButtonMeta: ComponentMeta = {
  slug: "flying-button",
  name: "Botão voador",
  exportName: "FlyingButton",
  category: "Botões",
  description:
    "Um botão que decola: os propulsores acendem, soltam fumaça e ele flutua até descer e pousar. O cursor sobe junto, dá para arrastar o botão no ar e, com a rampa, um clique leva ele pela parede e pelo teto.",
  preview: "fill",
  replay: true,
  usage: { className: "" },
  notes: [
    "A fumaça é um fluido simulado numa grade pequena (CPU, canvas 2D) que pausa fora da tela e para quando some. O componente ocupa a caixa inteira (`h-full w-full`): o botão fica no chão dela e sobe até `altitude`.",
    "Com `trigger=\"hover\"` o mouse inicia o voo ao entrar no botão e o cursor de verdade fica escondido enquanto o desenhado sobe junto; ao tocar, o voo sempre começa no toque. Enter e Espaço também iniciam. Arrastar o botão no ar o move, e ele pousa onde você soltar.",
    "Com `prefers-reduced-motion` o botão não voa nem solta fumaça: fica no chão e só dispara `onClick`.",
  ],
  presets: [
    { name: "Padrão", values: {} },
    { name: "Com rampa", values: { ramp: true, trigger: "click", carryCursor: false } },
    { name: "Foguete grande", values: { size: "large", jets: 3, smoke: 1.4, turbulence: 1.3, altitude: 220 } },
    { name: "Voo firme", values: { wobble: 0, turbulence: 0.6 } },
  ],
  groups: [
    {
      title: "Cores",
      controls: [
        { key: "thrustColor", label: "Empuxo", kind: "color", default: "#8ec5ff" },
        { key: "smokeColor", label: "Fumaça", kind: "color", default: "#eef1f6" },
        { key: "buttonColor", label: "Botão", kind: "color", default: "#27272a" },
        { key: "textColor", label: "Texto", kind: "color", default: "#f5f5f5" },
        { key: "rampColor", label: "Rampa", kind: "color", default: "#25222b" },
      ],
    },
    {
      title: "Botão",
      controls: [
        {
          key: "size",
          label: "Tamanho",
          kind: "select",
          options: [
            { value: "small", label: "small" },
            { value: "medium", label: "medium" },
            { value: "large", label: "large" },
            { value: "extra-large", label: "extra-large" },
          ],
          default: "medium",
        },
        {
          key: "trigger",
          label: "Gatilho",
          kind: "select",
          options: [
            { value: "hover", label: "hover" },
            { value: "click", label: "click" },
          ],
          default: "hover",
        },
        { key: "radius", label: "Raio", kind: "range", min: 0, max: 31, step: 1, default: 22 },
        { key: "thrusters", label: "Propulsores", kind: "toggle", default: true },
        { key: "carryCursor", label: "Carregar cursor", kind: "toggle", default: true },
      ],
    },
    {
      title: "Voo",
      controls: [
        { key: "altitude", label: "Altitude", kind: "range", min: 60, max: 360, step: 1, default: 170 },
        { key: "hoverTime", label: "Tempo de hover", kind: "range", min: 0.5, max: 8, step: 0.1, default: 2.4 },
        { key: "jets", label: "Jatos", kind: "range", min: 1, max: 4, step: 1, default: 2 },
        { key: "wobble", label: "Balanço", kind: "range", min: 0, max: 3, step: 0.1, default: 1 },
      ],
    },
    {
      title: "Fumaça",
      controls: [
        { key: "smoke", label: "Fumaça", kind: "range", min: 0, max: 3, step: 0.1, default: 1 },
        { key: "turbulence", label: "Turbulência", kind: "range", min: 0, max: 3, step: 0.1, default: 1 },
      ],
    },
    {
      title: "Rampa",
      controls: [{ key: "ramp", label: "Rampa", kind: "toggle", default: false }],
    },
  ],
  props: [
    { name: "children", type: "ReactNode", default: '"Decolar"', description: "O rótulo do botão." },
    { name: "onClick", type: "(event) => void", default: "—", description: "Chamado no clique, inclusive com o botão no ar. Arrastar o botão voador o move, e ele pousa onde você soltar." },
    { name: "theme", type: '"dark" | "light"', default: '"dark"', description: "Escolhe as cores padrão e o sombreado da fumaça para uma página escura ou clara." },
    { name: "size", type: '"small" | "medium" | "large" | "extra-large"', default: '"medium"', description: "Tamanho do botão; pods, jatos, chamas e fumaça escalam junto." },
    { name: "radius", type: "number", default: "—", description: "Raio dos cantos em px. Sem valor, totalmente arredondado." },
    { name: "altitude", type: "number", default: "170", description: "Quanto o botão sobe, em px. Limitado pela altura do contêiner." },
    { name: "hoverTime", type: "number", default: "2.4", description: "Segundos que ele paira na altitude antes de descer e pousar." },
    { name: "jets", type: "number", default: "2", description: "Quantidade de jatos sob o botão, de 1 a 4." },
    { name: "thrusters", type: "boolean", default: "true", description: "Mostra os pods propulsores sob o botão. Desligado, os jatos saem direto da parte de baixo." },
    { name: "trigger", type: '"hover" | "click"', default: '"hover"', description: "Se passar o mouse ou clicar inicia o voo. O toque sempre inicia ao tocar. Com a rampa, um clique inicia o passeio." },
    { name: "carryCursor", type: "boolean", default: "true", description: "Leva o cursor para cima com o botão enquanto você passa o mouse e o devolve no pouso." },
    { name: "smoke", type: "number", default: "1", description: "Quanta fumaça os jatos e o impacto no chão produzem." },
    { name: "turbulence", type: "number", default: "1", description: "Quanto a fumaça se enrola e se avoluma." },
    { name: "wobble", type: "number", default: "1", description: "Intensidade das rajadas contra as quais o botão luta ao pairar. 0 voa totalmente firme." },
    { name: "ramp", type: "boolean", default: "false", description: "Adiciona uma rampa em laço à direita. Um clique leva o botão pela parede e pelo teto; ele sai pela ponta, pousa e volta rolando." },
    { name: "thrustColor", type: "string", default: "—", description: "Cor das chamas e da luz que elas projetam. O padrão é um azul claro do tema." },
    { name: "smokeColor", type: "string", default: "—", description: "Cor base da fumaça. As sombras dela são derivadas disso." },
    { name: "buttonColor", type: "string", default: "—", description: "Preenchimento do botão. O padrão é cinza escuro no tema dark e quase preto no light." },
    { name: "textColor", type: "string", default: "—", description: "Cor do rótulo." },
    { name: "rampColor", type: "string", default: "—", description: "Cor da rampa. O padrão é uma superfície elevada do tema." },
    { name: "className", type: "string", default: "—", description: "Classes extras no palco (use h-full w-full para ocupar a caixa)." },
    { name: "style", type: "CSSProperties", default: "—", description: "Estilo extra no palco." },
  ],
};
