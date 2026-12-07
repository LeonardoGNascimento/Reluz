"use client";

import { useEffect, useRef, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";

export type FlyingButtonProps = {
  /** O rótulo do botão. */
  children?: ReactNode;
  /** Chamado no clique, inclusive com o botão no ar. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Escolhe as cores padrão e o sombreado da fumaça para uma página escura ou clara. */
  theme?: "dark" | "light";
  /** Tamanho do botão; pods, jatos, chamas e fumaça escalam junto. */
  size?: "small" | "medium" | "large" | "extra-large";
  /** Raio dos cantos em px. Sem valor, totalmente arredondado. */
  radius?: number;
  /** Quanto o botão sobe, em px (limitado pela altura do contêiner). */
  altitude?: number;
  /** Segundos pairando na altitude antes de descer. */
  hoverTime?: number;
  /** Quantidade de jatos sob o botão, de 1 a 4. */
  jets?: number;
  /** Mostra os pods propulsores sob o botão. */
  thrusters?: boolean;
  /** O que inicia o voo: passar o mouse ou clicar. O toque sempre inicia ao tocar. */
  trigger?: "hover" | "click";
  /** Leva o cursor para cima junto com o botão enquanto você passa o mouse. */
  carryCursor?: boolean;
  /** Quanta fumaça os jatos e o impacto no chão produzem. */
  smoke?: number;
  /** Quanto a fumaça se enrola e se avoluma. */
  turbulence?: number;
  /** Intensidade das rajadas contra as quais o botão luta ao pairar. 0 voa firme. */
  wobble?: number;
  /** Adiciona uma rampa em laço à direita; um clique leva o botão pela parede e pelo teto. */
  ramp?: boolean;
  /** Cor das chamas e da luz que elas projetam. */
  thrustColor?: string;
  /** Cor base da fumaça; as sombras são derivadas dela. */
  smokeColor?: string;
  /** Preenchimento do botão. */
  buttonColor?: string;
  /** Cor do rótulo. */
  textColor?: string;
  /** Cor da rampa. */
  rampColor?: string;
  className?: string;
  style?: CSSProperties;
};

// ---------------------------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------------------------

const SIZES = {
  small: { h: 36, px: 18, fs: 12.5 },
  medium: { h: 44, px: 22, fs: 14 },
  large: { h: 52, px: 26, fs: 16 },
  "extra-large": { h: 62, px: 30, fs: 18 },
} as const;

const THEMES = {
  dark: { bg: "#27272a", ink: "#f5f5f5", glow: "#8ec5ff", ramp: "#25222b", pod: "#18181b", smoke: "#eef1f6", shade: 0.68 },
  light: { bg: "#111113", ink: "#fafafa", glow: "#6db3ff", ramp: "#e4e2dd", pod: "#0b0b0c", smoke: "#d3d8e1", shade: 0.42 },
} as const;

const POD_OUT = 5; // quanto o pod sai por baixo do botão (px, tamanho médio)
const FLOOR_GAP = 12; // folga entre o chão (onde o botão pousa) e a borda de baixo do palco, px
const GRAVITY = 1300; // px/s², queda livre depois da rampa
const HOVER_THRUST = 0.9; // empuxo que sustenta o botão
const THRUST_PER_ACCEL = 1 / 1333; // empuxo extra por px/s² de aceleração para cima

// Rampa: medidas no tamanho médio (px) do traçado de referência; `home` é a posição x do botão em repouso (fração da largura).
const RAMP = { right: 44.1, radius: 129.1, top: 286.4, stroke: 12.2, flat: 121.7, home: 0.4287 };

// Progresso do passeio na rampa (fração do caminho) ao longo do tempo.
const RIDE_T = [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.83];
const RIDE_P = [0, 0.024, 0.104, 0.23, 0.416, 0.557, 0.682, 0.777, 0.88, 1];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth5 = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const smooth5dd = (t: number) => 60 * t * (t - 1) * (2 * t - 1);
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Interpolação monótona (Fritsch-Carlson) de uma tabela com xs crescente. */
function pchip(xs: number[], ys: number[], x: number) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0;
  while (x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const slope = (k: number) => (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]);
  const tangent = (k: number) => {
    if (k === 0) return slope(0);
    if (k === n - 1) return slope(n - 2);
    const a = slope(k - 1);
    const b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const t = (x - xs[i]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * tangent(i) + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * tangent(i + 1)
  );
}

/** Converte qualquer cor CSS em [r, g, b] passando por um canvas de 1 px. */
function rgbOf(color: string, fallback: [number, number, number]): [number, number, number] {
  if (typeof document === "undefined") return fallback;
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return fallback;
    g.fillStyle = "#000";
    g.fillStyle = color;
    g.fillRect(0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------------------------
// Fluido da fumaça: "fluidos estáveis" (Stam) numa grade pequena, velocidade em células/s
// ---------------------------------------------------------------------------------------------

type Fluid = ReturnType<typeof createFluid>;

function createFluid(W: number, H: number) {
  const rows = Math.max(40, Math.round(H / Math.max(4.2, Math.sqrt((W * H) / 15000))));
  const cs = H / rows;
  const cols = Math.ceil(W / cs);
  const gw = cols + 2;
  const gh = rows + 2;
  const n = gw * gh;
  const u = new Float32Array(n);
  const v = new Float32Array(n);
  const u0 = new Float32Array(n);
  const v0 = new Float32Array(n);
  const p = new Float32Array(n);
  const div = new Float32Array(n);
  const w = new Float32Array(n);
  // a densidade vive numa grade com o dobro da resolução da velocidade: contornos nítidos sem ruído
  const DS = 2;
  const dcols = cols * DS;
  const drows = rows * DS;
  const dgw = dcols + 2;
  const dgh = drows + 2;
  const dn = dgw * dgh;
  const d = new Float32Array(dn);
  const d1 = new Float32Array(dn);
  const d2 = new Float32Array(dn);
  const img = new ImageData(dcols, drows);
  const pix = new Uint32Array(img.data.buffer);

  const bil = (a: Float32Array, x: number, y: number) => {
    x = x < 0.001 ? 0.001 : x > gw - 1.001 ? gw - 1.001 : x;
    y = y < 0.001 ? 0.001 : y > gh - 1.001 ? gh - 1.001 : y;
    const i = x | 0;
    const j = y | 0;
    const fx = x - i;
    const fy = y - j;
    const k = i + j * gw;
    return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + gw] * (1 - fx) + a[k + gw + 1] * fx) * fy;
  };
  const bilD = (a: Float32Array, x: number, y: number) => {
    x = x < 0.001 ? 0.001 : x > dgw - 1.001 ? dgw - 1.001 : x;
    y = y < 0.001 ? 0.001 : y > dgh - 1.001 ? dgh - 1.001 : y;
    const i = x | 0;
    const j = y | 0;
    const fx = x - i;
    const fy = y - j;
    const k = i + j * dgw;
    return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + dgw] * (1 - fx) + a[k + dgw + 1] * fx) * fy;
  };

  const project = (iters: number) => {
    for (let j = 1; j <= rows; j++) {
      for (let i = 1; i <= cols; i++) {
        const k = i + j * gw;
        div[k] = 0.5 * (u[k + 1] - u[k - 1] + v[k + gw] - v[k - gw]);
      }
    }
    const base = (rows + 1) * gw;
    const last = rows * gw;
    for (let it = 0; it < iters; it++) {
      for (let j = 1; j <= rows; j++) {
        for (let i = 1; i <= cols; i++) {
          const k = i + j * gw;
          p[k] = (p[k - 1] + p[k + 1] + p[k - gw] + p[k + gw] - div[k]) * 0.25;
        }
      }
      // chão: parede sólida (gradiente de pressão nulo); topo e laterais ficam abertos (p = 0)
      for (let i = 0; i < gw; i++) p[base + i] = p[last + i];
    }
    for (let j = 1; j <= rows; j++) {
      for (let i = 1; i <= cols; i++) {
        const k = i + j * gw;
        u[k] -= 0.5 * (p[k + 1] - p[k - 1]);
        v[k] -= 0.5 * (p[k + gw] - p[k - gw]);
      }
    }
    for (let i = 0; i < gw; i++) {
      v[last + i] = 0;
      v[base + i] = 0;
    }
  };

  return {
    cs,
    cols,
    rows,
    /** pixels -> coordenadas da grade de velocidade */
    toGrid: (px: number) => px / cs + 0.5,
    clear() {
      u.fill(0);
      v.fill(0);
      d.fill(0);
      p.fill(0);
    },
    /** Soma densidade e puxa a velocidade para (vx, vy) num círculo; coordenadas e raio em células da velocidade. */
    splat(gx: number, gy: number, radius: number, dens: number, vx: number, vy: number, pull: number) {
      const r = Math.ceil(radius);
      const i0 = Math.max(1, Math.floor(gx - r));
      const i1 = Math.min(cols, Math.ceil(gx + r));
      const j0 = Math.max(1, Math.floor(gy - r));
      const j1 = Math.min(rows, Math.ceil(gy + r));
      if (pull > 0) {
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const dx = i - gx;
            const dy = j - gy;
            const q = 1 - (dx * dx + dy * dy) / (radius * radius);
            if (q <= 0) continue;
            const k = i + j * gw;
            const a = q * q * pull;
            u[k] += (vx - u[k]) * a;
            v[k] += (vy - v[k]) * a;
          }
        }
      }
      // densidade na grade fina
      const dgx = (gx - 0.5) * DS + 0.5;
      const dgy = (gy - 0.5) * DS + 0.5;
      const dr = radius * DS;
      const di0 = Math.max(1, Math.floor(dgx - dr));
      const di1 = Math.min(dcols, Math.ceil(dgx + dr));
      const dj0 = Math.max(1, Math.floor(dgy - dr));
      const dj1 = Math.min(drows, Math.ceil(dgy + dr));
      for (let j = dj0; j <= dj1; j++) {
        for (let i = di0; i <= di1; i++) {
          const dx = i - dgx;
          const dy = j - dgy;
          const q = 1 - (dx * dx + dy * dy) / (dr * dr);
          if (q <= 0) continue;
          d[i + j * dgw] += dens * q * q;
        }
      }
    },
    step(dt: number, confinement: number, buoyancy: number, fade: number, diffuse: number) {
      for (let j = 1; j <= rows; j++) {
        for (let i = 1; i <= cols; i++) {
          const k = i + j * gw;
          w[k] = 0.5 * (v[k + 1] - v[k - 1] - (u[k + gw] - u[k - gw]));
        }
      }
      for (let j = 2; j < rows; j++) {
        for (let i = 2; i < cols; i++) {
          const k = i + j * gw;
          const ex = 0.5 * (Math.abs(w[k + 1]) - Math.abs(w[k - 1]));
          const ey = 0.5 * (Math.abs(w[k + gw]) - Math.abs(w[k - gw]));
          const len = Math.hypot(ex, ey) + 1e-5;
          u[k] += (ey / len) * w[k] * confinement * dt;
          v[k] -= (ex / len) * w[k] * confinement * dt;
          // empuxo: a fumaça quente sobe um pouco (lê a densidade da grade fina)
          const dk = ((i - 0.5) * DS + 0.5) | 0;
          const dl = ((j - 0.5) * DS + 0.5) | 0;
          v[k] -= Math.min(d[dk + dl * dgw], 2) * buoyancy * dt;
        }
      }
      // advecção da velocidade (RK2)
      for (let j = 1; j <= rows; j++) {
        for (let i = 1; i <= cols; i++) {
          const k = i + j * gw;
          const xm = i - 0.5 * dt * u[k];
          const ym = j - 0.5 * dt * v[k];
          const xb = i - dt * bil(u, xm, ym);
          const yb = j - dt * bil(v, xm, ym);
          u0[k] = bil(u, xb, yb);
          v0[k] = bil(v, xb, yb);
        }
      }
      u.set(u0);
      v.set(v0);
      project(18);
      // amortecimento da velocidade (viscosidade): evita que o sopro do chão espirre longe demais
      for (let k = 0; k < n; k++) {
        u[k] *= 0.99;
        v[k] *= 0.99;
      }
      // advecção da densidade (semi-lagrangiana) + um fio de difusão
      for (let j = 1; j <= drows; j++) {
        for (let i = 1; i <= dcols; i++) {
          const k = i + j * dgw;
          const vx = (i - 0.5) / DS + 0.5;
          const vy = (j - 0.5) / DS + 0.5;
          const uu = bil(u, vx, vy);
          const vv = bil(v, vx, vy);
          d1[k] = bilD(d, i - dt * uu * DS, j - dt * vv * DS);
        }
      }
      for (let j = 1; j <= drows; j++) {
        for (let i = 1; i <= dcols; i++) {
          const k = i + j * dgw;
          const avg = (4 * d1[k] + 2 * (d1[k - 1] + d1[k + 1] + d1[k - dgw] + d1[k + dgw]) + d1[k - dgw - 1] + d1[k - dgw + 1] + d1[k + dgw - 1] + d1[k + dgw + 1]) / 16;
          d2[k] = lerp(d1[k], avg, diffuse) * fade;
        }
      }
      d.set(d2);
      for (let i = 0; i < dgw; i++) d[i] = 0;
      for (let j = 0; j < dgh; j++) {
        d[j * dgw] = 0;
        d[j * dgw + dgw - 1] = 0;
      }
    },
    maxDensity() {
      let m = 0;
      for (let j = 1; j <= drows; j++) for (let i = 1; i <= dcols; i++) m = Math.max(m, d[i + j * dgw]);
      return m;
    },
    /** Pinta a densidade na imagem: cor clara, sombra derivada, alfa pela densidade. */
    paint(light: [number, number, number], shadow: [number, number, number]) {
      const fadeRows = Math.max(4, Math.round(26 / (cs / DS)));
      for (let j = 1; j <= drows; j++) {
        const floorFade = j > drows - fadeRows ? smoothstep(0, 1, (drows - j + 0.5) / fadeRows) : 1;
        for (let i = 1; i <= dcols; i++) {
          const k = i + j * dgw;
          const dd = d[k];
          const o = (j - 1) * dcols + (i - 1);
          if (dd < 0.004) {
            pix[o] = 0;
            continue;
          }
          // a luz vem de cima-esquerda: a face voltada para ela clareia, a oposta escurece
          const lit = clamp((d[k + 1] - d[k - 1]) * 0.6 + (d[k + dgw] - d[k - dgw]) * 0.8, -1, 1);
          const body = smoothstep(0.2, 4.6, dd);
          const t = clamp(0.46 * body + 0.06 * lit * smoothstep(0, 1, dd), 0, 1);
          const a = clamp((1 - Math.exp(-dd * 1.5)) * floorFade, 0, 1);
          const r = lerp(light[0], shadow[0], t);
          const g = lerp(light[1], shadow[1], t);
          const b = lerp(light[2], shadow[2], t);
          pix[o] = ((a * 255) << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
        }
      }
      return img;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------------------------

type Phase = "idle" | "ignite" | "rise" | "hover" | "descend" | "land" | "ride" | "fall" | "rest" | "return";

type Api = {
  onMove: (e: PointerEvent<HTMLElement>) => void;
  onDown: (e: PointerEvent<HTMLElement>) => void;
  onUp: (e: PointerEvent<HTMLElement>) => void;
  onLeave: () => void;
  onClick: (e: MouseEvent<HTMLElement>) => void;
  wake: () => void;
  relayout: () => void;
};

export function FlyingButton({
  children = "Decolar",
  onClick,
  theme = "dark",
  size = "medium",
  radius,
  altitude = 170,
  hoverTime = 2.4,
  jets = 2,
  thrusters = true,
  trigger = "hover",
  carryCursor = true,
  smoke = 1,
  turbulence = 1,
  wobble = 1,
  ramp = false,
  thrustColor,
  smokeColor,
  buttonColor,
  textColor,
  rampColor,
  className,
  style,
}: FlyingButtonProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<SVGSVGElement>(null);
  const rampBackRef = useRef<SVGPathElement>(null);
  const rampEdgeRef = useRef<SVGPathElement>(null);
  const rampSvgRef = useRef<SVGSVGElement>(null);

  const th = THEMES[theme];
  const sz = SIZES[size];
  const nJets = clamp(Math.round(jets), 1, 4);

  // últimas props, lidas pelo laço de animação sem recriá-lo
  const cfg = useRef({ theme, size, altitude, hoverTime, nJets, thrusters, trigger, carryCursor, smoke, turbulence, wobble, ramp, thrustColor, smokeColor, onClick });
  const api = useRef<Api | null>(null);

  useEffect(() => {
    cfg.current = { theme, size, altitude, hoverTime, nJets, thrusters, trigger, carryCursor, smoke, turbulence, wobble, ramp, thrustColor, smokeColor, onClick };
    api.current?.relayout();
    api.current?.wake();
  });

  useEffect(() => {
    const root = rootRef.current;
    const btn = btnRef.current;
    const canvas = canvasRef.current;
    const cursorEl = cursorRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !btn || !canvas || !cursorEl || !ctx) return;

    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rnd = (() => {
      let s = 0x9e3779b9;
      return () => {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        return ((s >>> 0) % 100000) / 100000;
      };
    })();
    const phases = Array.from({ length: 9 }, () => rnd() * 6.28);

    const g = { W: 0, H: 0, bw: 0, bh: 0, s: 1, dpr: 1, pod: POD_OUT };
    const st = {
      phase: "idle" as Phase,
      pt: 0,
      clock: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      ax: 0,
      ox: 0,
      oy: 0,
      ovx: 0,
      ovy: 0,
      tilt: 0,
      tiltV: 0,
      thrust: 0,
      from: 0,
      to: 0,
      dur: 1,
      hoverElapsed: 0,
      armed: true,
      dragging: false,
      dragMoved: false,
      grabX: 0,
      grabY: 0,
      tx: 0,
      ty: 0,
      px: 0,
      py: 0,
      pin: false,
      ptype: "mouse",
      carry: false,
      rigid: true,
      entryX: 0,
      entryY: 0,
      curX: 0,
      curY: 0,
      offX: 0,
      offY: 0,
      hit: false,
      riding: false,
      rideX0: 0,
      landX: 0,
      fallT: 0,
      returnFrom: 0,
      thrustLand: 0,
      lastRamp: false,
    };
    let fluid: Fluid | null = null;
    let raf = 0;
    let last = 0;
    let acc = 0;
    let visible = true;
    let smokeAlive = false;
    let aliveCheck = 0;
    let colors = {
      light: [238, 241, 246] as [number, number, number],
      shadow: [110, 118, 134] as [number, number, number],
      glow: [142, 197, 255] as [number, number, number],
      key: "",
    };
    const smokeCanvas = document.createElement("canvas");
    const smokeCtx = smokeCanvas.getContext("2d");

    const floorLine = () => g.H - FLOOR_GAP;
    const restY = () => floorLine() - g.bh / 2 - (cfg.current.thrusters ? g.pod : 0) - 0.4;
    const homeX = () => (cfg.current.ramp ? g.W * RAMP.home : g.W / 2);
    const bounds = () => ({ x0: g.bw / 2 + 6, x1: g.W - g.bw / 2 - 6, y0: g.bh / 2 + 8, y1: restY() });

    // ---- geometria da rampa: faixa em laço à direita; o botão corre na face interna ----
    const rampGeo = () => {
      const sc = Math.min(g.s, floorLine() / 424.6, g.W / 760.5);
      const R = RAMP.radius * sc;
      const half = (RAMP.stroke / 2) * sc;
      const xr = g.W - RAMP.right * sc;
      const yTop = floorLine() - RAMP.top * sc;
      const xc = xr - R;
      const cyB = floorLine() + half - R;
      const cyT = yTop + R;
      const d = g.bh / 2 + (cfg.current.thrusters ? g.pod : 0);
      const Rc = Math.max(10, R - half - d);
      return { sc, R, half, xc, cyB, cyT, d, Rc, wall: Math.max(0, cyB - cyT), tip: xc - RAMP.flat * sc };
    };
    const drawRamp = () => {
      const svg = rampSvgRef.current;
      const back = rampBackRef.current;
      const edge = rampEdgeRef.current;
      if (!svg || !back || !edge || !cfg.current.ramp) return;
      svg.setAttribute("viewBox", `0 0 ${g.W} ${g.H}`);
      const r = rampGeo();
      const line = (off: number) => {
        const R = r.R - off;
        const pts: string[] = [];
        const push = (x: number, y: number) => pts.push(`${pts.length ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`);
        for (let i = 0; i <= 36; i++) {
          const a = Math.PI / 2 - (i / 36) * (Math.PI / 2);
          push(r.xc + R * Math.cos(a), r.cyB + R * Math.sin(a));
        }
        push(r.xc + R, r.cyT);
        for (let i = 0; i <= 36; i++) {
          const a = -(i / 36) * (Math.PI / 2);
          push(r.xc + R * Math.cos(a), r.cyT + R * Math.sin(a));
        }
        push(r.tip, r.cyT - R);
        return pts.join(" ");
      };
      back.setAttribute("d", line(0));
      back.setAttribute("stroke-width", String(RAMP.stroke * r.sc));
      edge.setAttribute("d", line(r.half - 0.6 * r.sc));
      edge.setAttribute("stroke-width", String(1.5 * r.sc));
    };
    /** Posição do centro do botão na rampa; `s` é a fração do caminho (0 a 1). */
    const ridePoint = (s: number, x0: number) => {
      const r = rampGeo();
      const floorY = floorLine() - r.d;
      const floorLen = Math.max(0, r.xc - x0);
      const arc = (Math.PI / 2) * r.Rc;
      const total = floorLen + arc + r.wall + arc + Math.max(0, r.xc - r.tip);
      const ss = s * total;
      if (ss <= floorLen) return { x: x0 + ss, y: floorY, a: 0 };
      let q = ss - floorLen;
      if (q <= arc) {
        const phi = Math.PI / 2 - q / r.Rc;
        return { x: r.xc + r.Rc * Math.cos(phi), y: r.cyB + r.Rc * Math.sin(phi), a: phi - Math.PI / 2 };
      }
      q -= arc;
      if (q <= r.wall) return { x: r.xc + r.Rc, y: r.cyB - q, a: -Math.PI / 2 };
      q -= r.wall;
      if (q <= arc) {
        const phi = -q / r.Rc;
        return { x: r.xc + r.Rc * Math.cos(phi), y: r.cyT + r.Rc * Math.sin(phi), a: phi - Math.PI / 2 };
      }
      q -= arc;
      return { x: r.xc - q, y: r.cyT - r.Rc, a: -Math.PI };
    };

    // ---- medidas ----
    const measure = () => {
      const c = cfg.current;
      const W = root.clientWidth;
      const H = root.clientHeight;
      const z = SIZES[c.size];
      const bw = btn.offsetWidth;
      const bh = btn.offsetHeight || z.h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const changed = W !== g.W || H !== g.H || bw !== g.bw || bh !== g.bh || dpr !== g.dpr;
      g.W = W;
      g.H = H;
      g.bw = bw;
      g.bh = bh;
      g.s = z.h / 44;
      g.pod = POD_OUT * g.s;
      g.dpr = dpr;
      if (!changed || W < 10 || H < 10) return;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      fluid = reduced ? null : createFluid(W, H - FLOOR_GAP);
      if (st.phase === "idle") {
        st.x = st.x === 0 ? homeX() : clamp(st.x, bounds().x0, bounds().x1);
        st.y = restY();
      }
      drawRamp();
      root.setAttribute("data-ready", "");
      write();
    };

    const updateColors = () => {
      const c = cfg.current;
      const t = THEMES[c.theme];
      const key = `${c.theme}|${c.thrustColor}|${c.smokeColor}`;
      if (key === colors.key) return;
      const smokeRgb = rgbOf(c.smokeColor ?? t.smoke, [238, 241, 246]);
      // a sombra deriva da cor da fumaça: escurece e puxa para o azul-acinzentado
      const shadow: [number, number, number] = [smokeRgb[0] * t.shade * 0.96, smokeRgb[1] * t.shade, smokeRgb[2] * t.shade * 1.08 + 8];
      const light: [number, number, number] = [lerp(smokeRgb[0], 255, 0.55), lerp(smokeRgb[1], 255, 0.55), lerp(smokeRgb[2], 255, 0.55)];
      colors = { light, shadow, glow: rgbOf(c.thrustColor ?? t.glow, [142, 197, 255]), key };
    };

    // ---- escrita no DOM ----
    const write = () => {
      const cx = st.x + st.ox;
      const cy = st.y + st.oy;
      btn.style.transform = `translate3d(${(cx - g.bw / 2).toFixed(2)}px, ${(cy - g.bh / 2).toFixed(2)}px, 0) rotate(${st.tilt.toFixed(5)}rad)`;
      root.style.setProperty("--fly-thrust", st.thrust.toFixed(3));
      if (st.hit) btn.setAttribute("data-hover", "");
      else btn.removeAttribute("data-hover");
      if (st.carry) {
        root.setAttribute("data-carry", "");
        cursorEl.style.transform = `translate3d(${(st.curX - 1.8).toFixed(2)}px, ${(st.curY - 1.8).toFixed(2)}px, 0)`;
      } else root.removeAttribute("data-carry");
      if (st.dragging) root.setAttribute("data-dragging", "");
      else root.removeAttribute("data-dragging");
    };

    // ---- jatos: posição dos bicos e direção ----
    const jetPoints = () => {
      const n = cfg.current.nJets;
      const cos = Math.cos(st.tilt);
      const sin = Math.sin(st.tilt);
      const cx = st.x + st.ox;
      const cy = st.y + st.oy;
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < n; i++) {
        const f = n === 1 ? 0.5 : 0.2 + (0.6 * i) / (n - 1);
        const lx = (f - 0.5) * g.bw;
        const ly = g.bh / 2 + (cfg.current.thrusters ? g.pod : 0);
        pts.push({ x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos });
      }
      return { pts, dx: -sin, dy: cos };
    };

    const emit = (dt: number) => {
      if (!fluid) return;
      const c = cfg.current;
      const T = st.thrust;
      if (T < 0.03 || c.smoke <= 0) return;
      const { pts, dx, dy } = jetPoints();
      const cs = fluid.cs;
      const s = g.s;
      const step = dt * 60;
      for (const pt of pts) {
        // distância do bico até o chão, ao longo do jato
        const reach = dy > 0.25 ? Math.min((floorLine() - 4 - pt.y) / dy, 240 * s) : 0;
        // coluna do jato: empurra o ar para baixo e solta só um véu fino de fumaça
        for (let k = 0; k < reach; k += cs * 0.9) {
          const wgt = 1 - 0.55 * (k / reach);
          const gx = fluid.toGrid(pt.x + dx * k + (rnd() - 0.5) * 2 * s);
          const gy = fluid.toGrid(pt.y + dy * k);
          fluid.splat(gx, gy, 2.2 * s, c.smoke * T * 0.012 * step * (0.8 + rnd() * 0.4), dx * (250 / cs) * T * wgt, dy * (250 / cs) * T * wgt, 0.45);
        }
        // impacto no chão: a fumaça grossa nasce aqui e rola para os lados
        if (reach > 0 && reach < 240 * s) {
          const hx = pt.x + dx * reach;
          const hy = pt.y + dy * reach;
          const near = clamp(1.15 - reach / (300 * s), 0.35, 1);
          for (const side of [-1, 1]) {
            fluid.splat(fluid.toGrid(hx + side * 9 * s), fluid.toGrid(hy), 4.6 * s, c.smoke * T * near * 2.6 * step * (0.8 + rnd() * 0.4), (side * 240) / cs, -80 / cs, 0.3);
          }
        }
      }
    };

    /** Sopro no chão quando o botão toca: duas ondas de fumaça para os lados. */
    const boom = () => {
      if (!fluid) return;
      const c = cfg.current;
      if (c.smoke <= 0) return;
      const cs = fluid.cs;
      const gx = fluid.toGrid(st.x);
      const gy = fluid.toGrid(floorLine() - 3);
      const reach = (g.bw * 0.9 + 40 * g.s) / cs;
      for (let side = -1; side <= 1; side += 2) {
        for (let k = 0; k < 8; k++) {
          const f = k / 7;
          fluid.splat(gx + side * f * reach * 0.5, gy - 2 - f * 2, 3.2 * g.s, 0.9 * c.smoke, ((side * (60 + 30 * (1 - f)) * g.s) / cs) * 0.9, (-(10 + 14 * f) / cs) * 3, 0.6);
        }
      }
    };

    const drawFrame = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      if (fluid && smokeAlive && smokeCtx) {
        updateColors();
        const img = fluid.paint(colors.light, colors.shadow);
        if (smokeCanvas.width !== img.width || smokeCanvas.height !== img.height) {
          smokeCanvas.width = img.width;
          smokeCanvas.height = img.height;
        }
        smokeCtx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(smokeCanvas, 0, 0, fluid.cols * fluid.cs, fluid.rows * fluid.cs);
      }
      const T = st.thrust;
      if (T <= 0.02) return;
      updateColors();
      const [r, gg, b] = colors.glow;
      const { pts } = jetPoints();
      const s = g.s;
      const tt = clamp(T, 0, 1);
      const flick = 0.94 + 0.06 * Math.sin(st.clock * 53) + 0.03 * Math.sin(st.clock * 97);
      const len = (12 + 26 * clamp(T, 0, 1.25)) * s * flick;
      // luz difusa sob o botão
      const hx = st.x + st.ox;
      const hy = st.y + st.oy + g.bh / 2 + 20 * s;
      const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, 110 * s);
      halo.addColorStop(0, `rgba(${r},${gg},${b},${0.13 * tt})`);
      halo.addColorStop(0.82, `rgba(${r},${gg},${b},${0.05 * tt})`);
      halo.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(hx - 140 * s, hy - 140 * s, 280 * s, 280 * s);
      for (const pt of pts) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(st.tilt);
        const wide = 10 * s;
        const glow = ctx.createLinearGradient(0, 0, 0, len * 1.15);
        glow.addColorStop(0, `rgba(${r},${gg},${b},${0.75 * tt})`);
        glow.addColorStop(1, `rgba(${r},${gg},${b},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.roundRect(-wide / 2, -1, wide, len * 1.15, wide / 2);
        ctx.fill();
        const core = 4.2 * s;
        const hot = ctx.createLinearGradient(0, 0, 0, len);
        hot.addColorStop(0, "rgba(255,255,255,0.98)");
        hot.addColorStop(0.6, `rgba(${lerp(r, 255, 0.7) | 0},${lerp(gg, 255, 0.7) | 0},${lerp(b, 255, 0.7) | 0},0.8)`);
        hot.addColorStop(1, `rgba(${r},${gg},${b},0)`);
        ctx.fillStyle = hot;
        ctx.beginPath();
        ctx.roundRect(-core / 2, -1, core, len, core / 2);
        ctx.fill();
        ctx.restore();
      }
    };

    // ---- fases ----
    const startRise = () => {
      const b = bounds();
      st.phase = "rise";
      st.pt = 0;
      st.from = st.y;
      st.to = Math.max(b.y0, b.y1 - Math.max(20, cfg.current.altitude));
      st.dur = 0.0075 * Math.abs(st.from - st.to) + 0.05;
    };
    const startDescend = () => {
      st.phase = "descend";
      st.pt = 0;
      st.from = st.y;
      st.to = bounds().y1;
      st.dur = Math.max(0.5, 0.0128 * Math.abs(st.to - st.from));
    };
    const pointerInsideRest = () => Math.abs(st.px - st.x) <= g.bw / 2 && Math.abs(st.py - restY()) <= g.bh / 2;
    const launch = (fromHover: boolean) => {
      if (reduced || st.phase !== "idle") return;
      st.phase = "ignite";
      st.pt = 0;
      st.hoverElapsed = -0.13;
      st.armed = false;
      st.y = restY();
      st.carry = fromHover && cfg.current.carryCursor && st.ptype === "mouse" && st.pin;
      if (st.carry) {
        st.rigid = true;
        st.entryX = st.x;
        st.entryY = st.y;
        st.curX = st.px;
        st.curY = st.py;
        st.offX = 0;
        st.offY = 0;
      }
      wake();
    };
    const startRide = () => {
      if (reduced) return;
      st.phase = "ride";
      st.pt = 0;
      st.riding = true;
      st.rideX0 = st.x;
      st.carry = false;
      st.thrust = 0;
      st.tilt = st.tiltV = 0;
      st.ox = st.oy = st.ovx = st.ovy = 0;
      wake();
    };

    // ---- dinâmica ----
    const update = (dt: number) => {
      const c = cfg.current;
      st.clock += dt;
      st.pt += dt;
      const b = bounds();
      const prevVx = st.vx;
      const prevX = st.x;
      const prevY = st.y;
      let thrust = st.thrust;
      let airborne = false;
      let ayBase = 0;

      switch (st.phase) {
        case "ignite":
          thrust = clamp(2 * (st.pt - 0.117), 0, 1.2);
          if (st.pt >= 0.555) startRise();
          break;
        case "rise": {
          airborne = true;
          const tau = clamp(st.pt / st.dur, 0, 1);
          if (!st.dragging) {
            st.y = st.from + (st.to - st.from) * smooth5(tau);
            ayBase = ((st.to - st.from) * smooth5dd(tau)) / (st.dur * st.dur);
          }
          if (tau >= 1) {
            st.phase = "hover";
            st.hoverElapsed = -0.13;
          }
          break;
        }
        case "hover":
          airborne = true;
          if (!st.dragging) st.hoverElapsed += dt;
          if (st.hoverElapsed >= c.hoverTime && !st.dragging) startDescend();
          break;
        case "descend": {
          airborne = true;
          const tau = clamp(st.pt / st.dur, 0, 1);
          if (!st.dragging) {
            st.y = st.from + (st.to - st.from) * smooth5(tau);
            ayBase = ((st.to - st.from) * smooth5dd(tau)) / (st.dur * st.dur);
          }
          if (tau >= 1) {
            st.phase = "land";
            st.pt = 0;
            st.thrustLand = Math.max(thrust, 0.6);
            boom();
          }
          break;
        }
        case "land":
          thrust = st.thrustLand * Math.exp(-6 * st.pt);
          if (thrust < 0.012) {
            thrust = 0;
            st.phase = st.riding ? "rest" : "idle";
            st.pt = 0;
          }
          break;
        case "ride": {
          const pt = ridePoint(pchip(RIDE_T, RIDE_P, st.pt), st.rideX0);
          st.x = pt.x;
          st.y = pt.y;
          st.tilt = pt.a;
          thrust = 0;
          if (st.pt >= RIDE_T[RIDE_T.length - 1]) {
            const q = ridePoint(pchip(RIDE_T, RIDE_P, st.pt - 0.02), st.rideX0);
            st.vx = (st.x - q.x) / 0.02;
            st.vy = 0;
            st.phase = "fall";
            st.fallT = 0;
            const r = rampGeo();
            st.landX = r.tip - 205 * r.sc;
          }
          break;
        }
        case "fall": {
          st.fallT += dt;
          const ft = st.fallT;
          airborne = true;
          st.tilt = -Math.PI - Math.PI * smooth5(clamp(ft / 0.3, 0, 1));
          if (ft < 0.25) {
            st.vy += GRAVITY * g.s * dt;
            thrust = 0;
          } else {
            const wx = 4.4;
            const wy = 2.6;
            const ax = wx * wx * (st.landX - st.x) - 2 * wx * st.vx;
            // o alvo fica um pouco abaixo do chão: o botão encosta com velocidade, como num pouso real
            const ay = wy * wy * (b.y1 + 28 * g.s - st.y) - 2 * wy * st.vy;
            st.vx += ax * dt;
            st.vy += ay * dt;
            thrust = Math.min(clamp(2 * (ft - 0.2), 0, 1.2), clamp(HOVER_THRUST - ay * THRUST_PER_ACCEL, 0.4, 1.2));
          }
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          if (ft > 0.4 && st.y >= b.y1) {
            st.y = b.y1;
            st.vx = st.vy = 0;
            st.tilt = st.tiltV = 0;
            st.phase = "land";
            st.pt = 0;
            st.thrustLand = Math.max(thrust, 0.6);
            boom();
          }
          break;
        }
        case "rest":
          if (st.pt > 0.9) {
            st.phase = "return";
            st.pt = 0;
            st.returnFrom = st.x;
          }
          break;
        case "return": {
          const tau = clamp(st.pt / 0.65, 0, 1);
          const e = tau < 0.5 ? 4 * tau * tau * tau : 1 - Math.pow(-2 * tau + 2, 3) / 2;
          st.x = lerp(st.returnFrom, homeX(), e);
          if (tau >= 1) {
            st.phase = "idle";
            st.riding = false;
            st.armed = !pointerInsideRest();
          }
          break;
        }
        default:
          break;
      }

      // arrasto: a base segue o ponteiro por uma mola criticamente amortecida
      if (st.dragging && (st.phase === "rise" || st.phase === "hover" || st.phase === "descend")) {
        const w = 7;
        const ax = w * w * (clamp(st.tx, b.x0, b.x1) - st.x) - 2 * w * st.vx;
        const ay = w * w * (clamp(st.ty, b.y0, b.y1 - 20) - st.y) - 2 * w * st.vy;
        st.vx += ax * dt;
        st.vy += ay * dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        ayBase = ay;
      }

      st.vx = (st.x - prevX) / dt;
      st.vy = (st.y - prevY) / dt;
      st.ax = lerp(st.ax, (st.vx - prevVx) / dt, 1 - Math.exp(-dt * 25));

      // rajadas de vento (só no ar): empurram a posição e o ângulo por molas soltas
      const gustAmp = c.wobble * (airborne || st.phase === "land" ? clamp(thrust, 0, 1) : 0);
      const t = st.clock;
      const noise = (i: number, f1: number, f2: number, f3: number) =>
        0.5 * Math.sin(f1 * t + phases[i]) + 0.3 * Math.sin(f2 * t + phases[i + 1]) + 0.2 * Math.sin(f3 * t + phases[i + 2]);
      const gx = noise(0, 1.3, 2.9, 5.1) * 150 * gustAmp;
      const gy = noise(3, 1.1, 3.3, 4.7) * 150 * gustAmp;
      const gth = noise(6, 1.7, 3.1, 5.9) * 2.2 * gustAmp;
      const wo = 7;
      const zo = 0.3;
      const oyAcc = -wo * wo * st.oy - 2 * zo * wo * st.ovy + gy;
      st.ovx += (-wo * wo * st.ox - 2 * zo * wo * st.ovx + gx) * dt;
      st.ovy += oyAcc * dt;
      st.ox += st.ovx * dt;
      st.oy += st.ovy * dt;
      if (st.phase !== "ride" && st.phase !== "fall") {
        const wt = 10;
        const target = st.phase === "return" ? 0 : clamp(0.0003 * st.ax, -0.35, 0.35);
        st.tiltV += (wt * wt * (target - st.tilt) - 2 * 0.2 * wt * st.tiltV + gth) * dt;
        st.tilt += st.tiltV * dt;
      }

      // o empuxo acompanha a aceleração vertical (o controlador de voo compensa o que a rajada tira)
      if (airborne && st.phase !== "fall") {
        let want = HOVER_THRUST + (-ayBase - oyAcc) * THRUST_PER_ACCEL;
        if (st.dragging) want += Math.abs(st.ax) * 0.0002;
        thrust = lerp(st.thrust, clamp(want, 0.35, 1.2), 1 - Math.exp(-dt * 30));
      }
      st.thrust = thrust;
    };

    // ---- cursor carregado ----
    const updateCursor = () => {
      if (!st.carry) return;
      const cx = st.x + st.ox;
      const cy = st.y + st.oy;
      if (st.rigid) {
        st.curX = st.px + (cx - st.entryX);
        st.curY = st.py + (cy - st.entryY);
        // se o cursor se afasta do botão, ele se solta e só volta ao ponteiro conforme o mouse anda
        if (Math.abs(st.curX - cx) > g.bw / 2 + 24 * g.s || Math.abs(st.curY - cy) > g.bh / 2 + 24 * g.s) {
          st.rigid = false;
          st.offX = st.curX - st.px;
          st.offY = st.curY - st.py;
        }
      } else {
        st.curX = st.px + st.offX;
        st.curY = st.py + st.offY;
      }
      st.hit = Math.abs(st.curX - cx) <= g.bw / 2 && Math.abs(st.curY - cy) <= g.bh / 2;
      if (st.phase === "idle" && (st.rigid || Math.hypot(st.offX, st.offY) < 2)) st.carry = false;
    };

    // ---- laço ----
    const frame = (ts: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, Math.max(0.001, (ts - last) / 1000)) : 1 / 60;
      last = ts;
      if (!visible) {
        last = 0;
        return;
      }
      if (g.W < 10) measure();
      update(dt);
      updateCursor();
      if (fluid) {
        acc += dt;
        let steps = 0;
        while (acc >= 1 / 60 && steps < 2) {
          emit(1 / 60);
          fluid.step(1 / 60, cfg.current.turbulence * 5, 3, 0.991, 0.13);
          acc -= 1 / 60;
          steps++;
        }
        if (steps === 2) acc = 0;
        aliveCheck += dt;
        if (st.thrust > 0.03) smokeAlive = true;
        else if (aliveCheck > 0.25) {
          aliveCheck = 0;
          smokeAlive = fluid.maxDensity() > 0.012;
        }
      }
      drawFrame();
      write();
      if (st.phase !== "idle" || smokeAlive || st.carry) raf = requestAnimationFrame(frame);
      else {
        last = 0;
        fluid?.clear();
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    // ---- ponteiro ----
    const local = (e: PointerEvent<HTMLElement>) => {
      const r = root.getBoundingClientRect();
      // coordenada de layout: divide pela escala de um ancestral com transform
      const sx = root.offsetWidth ? r.width / root.offsetWidth : 1;
      const sy = root.offsetHeight ? r.height / root.offsetHeight : 1;
      return { x: (e.clientX - r.left) / sx, y: (e.clientY - r.top) / sy };
    };
    const onBody = (x: number, y: number) => Math.abs(x - (st.x + st.ox)) <= g.bw / 2 && Math.abs(y - (st.y + st.oy)) <= g.bh / 2;
    const hitFly = () => onBody(st.curX, st.curY);
    const onMove = (e: PointerEvent<HTMLElement>) => {
      const p = local(e);
      const dx = p.x - st.px;
      const dy = p.y - st.py;
      st.px = p.x;
      st.py = p.y;
      st.pin = true;
      st.ptype = e.pointerType || "mouse";
      if (st.carry && !st.rigid) {
        const f = Math.exp(-Math.hypot(dx, dy) / 111);
        st.offX *= f;
        st.offY *= f;
      }
      if (st.dragging) {
        st.tx = p.x - st.grabX;
        st.ty = p.y - st.grabY;
        if (dx || dy) st.dragMoved = true;
      }
      if (!st.carry) {
        st.hit = onBody(p.x, p.y);
        const inside = pointerInsideRest();
        if (!inside && st.phase === "idle") st.armed = true;
        if (inside && st.phase === "idle" && st.armed && cfg.current.trigger === "hover" && e.pointerType !== "touch") launch(true);
      }
      if (st.carry) wake();
      else write();
    };
    const onDown = (e: PointerEvent<HTMLElement>) => {
      const p = local(e);
      st.px = p.x;
      st.py = p.y;
      st.pin = true;
      st.ptype = e.pointerType || "mouse";
      const onBtn = st.carry ? hitFly() : onBody(p.x, p.y);
      if (e.pointerType === "touch" && st.phase === "idle" && onBtn && !cfg.current.ramp) {
        launch(false);
        return;
      }
      if ((st.phase === "rise" || st.phase === "hover" || st.phase === "descend") && onBtn) {
        const cx = st.carry ? st.curX : p.x;
        const cy = st.carry ? st.curY : p.y;
        st.dragging = true;
        st.dragMoved = false;
        st.grabX = cx - st.x;
        st.grabY = cy - st.y;
        st.tx = st.x;
        st.ty = st.y;
        st.vx = st.vy = 0;
        if (st.phase !== "hover") {
          st.phase = "hover";
          st.hoverElapsed = Math.min(st.hoverElapsed, 0);
        }
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          /* sem captura de ponteiro */
        }
        wake();
      }
    };
    const onUp = (e: PointerEvent<HTMLElement>) => {
      if (!st.dragging) return;
      st.dragging = false;
      try {
        root.releasePointerCapture(e.pointerId);
      } catch {
        /* sem captura de ponteiro */
      }
      wake();
    };
    const onLeave = () => {
      st.pin = false;
      st.hit = false;
      if (st.phase === "idle") st.armed = true;
      st.carry = false; // o cursor de verdade volta quando o mouse sai do palco
      write();
    };
    const onClickRoot = (e: MouseEvent<HTMLElement>) => {
      const direct = e.target instanceof Node && btn.contains(e.target);
      if (!direct && !(st.carry && hitFly())) return;
      if (st.dragMoved) {
        st.dragMoved = false;
        return;
      }
      const c = cfg.current;
      c.onClick?.(e);
      if (c.ramp && (st.phase === "idle" || st.phase === "ignite")) {
        startRide();
        return;
      }
      if (st.phase === "idle" && (c.trigger === "click" || e.detail === 0)) launch(false);
    };

    // ---- observadores ----
    const ro = new ResizeObserver(() => {
      measure();
      wake();
    });
    ro.observe(root);
    ro.observe(btn);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) wake();
    });
    io.observe(root);
    measure();
    if (st.x === 0) st.x = homeX();
    st.y = restY();
    st.lastRamp = cfg.current.ramp;
    write();

    api.current = {
      onMove,
      onDown,
      onUp,
      onLeave,
      onClick: onClickRoot,
      wake,
      relayout: () => {
        measure();
        if (st.phase === "idle" && !st.carry) {
          if (cfg.current.ramp !== st.lastRamp) {
            st.lastRamp = cfg.current.ramp;
            st.x = homeX();
          }
          st.x = clamp(st.x || homeX(), bounds().x0, bounds().x1);
          st.y = restY();
          drawRamp();
          write();
        }
      },
    };

    return () => {
      api.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const vars = {
    "--fly-bg": buttonColor ?? th.bg,
    "--fly-ink": textColor ?? th.ink,
    "--fly-glow": thrustColor ?? th.glow,
    "--fly-ramp": rampColor ?? th.ramp,
    "--fly-pod": th.pod,
    "--fly-thrust": "0",
  } as CSSProperties;

  const k = sz.h / 44;
  const pods = thrusters
    ? Array.from({ length: nJets }, (_, i) => {
        const f = nJets === 1 ? 0.5 : 0.2 + (0.6 * i) / (nJets - 1);
        return (
          <span
            key={i}
            aria-hidden
            style={{
              position: "absolute",
              zIndex: -1,
              left: `${f * 100}%`,
              top: `calc(100% - ${3 * k}px)`,
              width: 14 * k,
              height: 8 * k,
              transform: "translateX(-50%)",
              borderRadius: "2px 2px 5px 5px",
              background: "linear-gradient(180deg, var(--fly-pod), color-mix(in srgb, var(--fly-pod) 80%, #000))",
              pointerEvents: "none",
            }}
          >
            <span
              style={{
                position: "absolute",
                bottom: 0,
                left: "50%",
                transform: "translateX(-50%)",
                width: 7 * k,
                height: 2 * k,
                borderRadius: "2px 2px 1px 1px",
                background: "color-mix(in srgb, var(--fly-glow) calc(var(--fly-thrust) * 100%), #3f3f46)",
                boxShadow: "0 1px 4px color-mix(in srgb, var(--fly-glow) calc(var(--fly-thrust) * 90%), transparent)",
              }}
            />
          </span>
        );
      })
    : null;

  return (
    <div
      ref={rootRef}
      data-theme={theme}
      data-trigger={trigger}
      className={`group/fly relative isolate h-full min-h-[240px] w-full touch-manipulation overflow-hidden data-[carry]:cursor-none ${className ?? ""}`}
      style={{ ...vars, ...style }}
      onPointerMove={(e) => api.current?.onMove(e)}
      onPointerDown={(e) => api.current?.onDown(e)}
      onPointerUp={(e) => api.current?.onUp(e)}
      onPointerCancel={(e) => api.current?.onUp(e)}
      onPointerLeave={() => api.current?.onLeave()}
      onClick={(e) => api.current?.onClick(e)}
    >
      <svg ref={rampSvgRef} aria-hidden className="pointer-events-none absolute inset-0 block h-full w-full fill-none" style={{ display: ramp ? "block" : "none" }}>
        <path ref={rampBackRef} style={{ stroke: "var(--fly-ramp)", strokeLinejoin: "round" }} />
        <path ref={rampEdgeRef} style={{ stroke: "color-mix(in srgb, var(--fly-ramp) 72%, #fff)", strokeLinejoin: "round" }} />
      </svg>
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 block h-full w-full" />
      <button
        ref={btnRef}
        type="button"
        className="invisible absolute top-0 left-0 z-[1] m-0 inline-flex touch-none items-center justify-center border-0 bg-transparent leading-none font-medium tracking-[0.01em] whitespace-nowrap outline-none select-none group-data-[ready]/fly:visible group-data-[trigger=click]/fly:cursor-pointer group-data-[carry]/fly:pointer-events-none group-data-[carry]/fly:cursor-none focus-visible:[outline:2px_solid_color-mix(in_srgb,var(--fly-ink)_60%,transparent)] focus-visible:[outline-offset:3px] data-[hover]:brightness-[1.12]"
        style={{
          height: sz.h,
          padding: `0 ${sz.px}px`,
          fontSize: sz.fs,
          borderRadius: radius ?? sz.h / 2,
          color: "var(--fly-ink)",
          fontFamily: "inherit",
          transformOrigin: "50% 50%",
          willChange: "transform",
          WebkitTapHighlightColor: "transparent",
        }}
      >
        {pods}
        <span aria-hidden className="pointer-events-none absolute inset-0" style={{ borderRadius: "inherit", background: "var(--fly-bg)" }} />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            borderRadius: "inherit",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.09), rgba(255,255,255,0) 46%), linear-gradient(0deg, color-mix(in srgb, var(--fly-glow) calc(var(--fly-thrust) * 34%), transparent), transparent 62%)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1), inset 0 -1px 0 rgba(0,0,0,0.25)",
          }}
        />
        <span className="relative">{children}</span>
      </button>
      <svg
        ref={cursorRef}
        aria-hidden
        viewBox="0 0 24 34"
        className="pointer-events-none absolute top-0 left-0 z-[3] hidden h-7 w-5 group-data-[carry]/fly:block"
        style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.28))", willChange: "transform" }}
      >
        <path d="M2.2 2.1v24.6l6.1-5.9 4.1 9.6 4.4-1.9-4.1-9.4h8.6z" fill="#0a0a0c" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
