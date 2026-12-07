"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement, type RefObject } from "react";

export type ThemeSwapVariant = "circle" | "liquid" | "eclipse" | "curtain" | "ink" | "pixel";
export type ThemeName = "light" | "dark";

export type ThemeSwapProps = {
  /** Estilo da troca: círculo, líquido, eclipse, cortina, nanquim ou pixel. */
  variant?: ThemeSwapVariant;
  /** Tema controlado. Sem ele, o botão lê e escreve o tema do alvo (data-theme, classe .dark, color-scheme). */
  theme?: ThemeName;
  /** Chamado com o tema novo, no começo da troca (bom para gravar a escolha). */
  onThemeChange?: (theme: ThemeName) => void;
  /** Como aplicar o tema. Roda uma vez, no fim da animação, e precisa ser síncrono. O padrão grava data-theme, .dark e color-scheme no alvo. */
  apply?: (theme: ThemeName) => void;
  /** Duração da transição em ms. Cada estilo tem a sua. */
  duration?: number;
  /** Tamanho do botão em px. */
  size?: number;
  /**
   * Onde o efeito acontece. "page" (padrão): a página inteira, com View Transitions.
   * Um elemento (ou ref): o efeito fica só dentro dele; o elemento precisa ter os tokens de tema por conta própria
   * (via [data-theme] ou .dark nele mesmo) e não ter stacking context entre ele e o botão.
   */
  scope?: "page" | RefObject<HTMLElement | null> | HTMLElement | null;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_MS: Record<ThemeSwapVariant, number> = { circle: 560, liquid: 1150, eclipse: 1100, curtain: 1150, ink: 1300, pixel: 1000 };
const ICON_RATIO: Record<ThemeSwapVariant, number> = { circle: 0.52, liquid: 0.56, eclipse: 0.6, curtain: 0.66, ink: 0.62, pixel: 0.56 };
const EASING: Record<ThemeSwapVariant, string> = {
  circle: "cubic-bezier(.65,0,.35,1)",
  liquid: "linear",
  eclipse: "cubic-bezier(.45,0,.4,1)",
  curtain: "cubic-bezier(.45,0,.35,1)",
  ink: "linear",
  pixel: "linear",
};

/* ------------------------------------------------------------------------------------------------
 * Curvas medidas da animação de referência (campo da onda do líquido e dedos da tinta, em baixa
 * dimensão: u(t) x v(espaço)). Valores em fração da altura (líquido) ou da distância ao canto mais
 * longe (tinta).
 * ---------------------------------------------------------------------------------------------- */
const LQ_BASE=[10750,10142,9550,8970,8401,7844,7301,6776,6273,5791,5333,4898,4485,4092,3717,3359,3017,2689,2375,2074,1785,1509,1245,993,753,525,309,105,-88,-268,-435,-591,-736,-870,-995,-1108,-1212,-1306,-1390,-1464,-1530,-1586,-1633,-1671,-1702,-1725,-1740,-1748,-1750];
const LQ_A=[[0,0,0,0,0],[-44,-35,-12,-4,-24],[-74,-66,-47,-22,-36],[-89,-75,-97,-41,-32],[-95,-54,-148,-52,-14],[-97,-3,-186,-47,8],[-102,67,-199,-31,24],[-116,140,-182,-9,29],[-141,200,-137,9,22],[-174,235,-74,19,9],[-213,238,-4,18,-6],[-253,212,61,9,-16],[-288,161,110,-4,-19],[-315,97,138,-17,-14],[-332,29,144,-24,-4],[-338,-34,129,-25,8],[-333,-84,100,-20,18],[-319,-119,62,-9,24],[-299,-137,22,3,25],[-275,-140,-16,15,21],[-249,-132,-48,25,14],[-224,-116,-71,31,4],[-200,-95,-85,34,-6],[-179,-73,-90,32,-15],[-160,-52,-88,27,-21],[-144,-33,-81,21,-23],[-130,-19,-69,14,-23],[-119,-9,-56,8,-20],[-110,-2,-41,3,-15],[-102,0,-27,-1,-8],[-91,0,-24,-1,-7],[-81,0,-21,-1,-6],[-71,0,-19,-1,-6],[-62,0,-16,-1,-5],[-53,0,-14,0,-4],[-45,0,-12,0,-4],[-38,0,-10,0,-3],[-32,0,-8,0,-2],[-26,0,-7,0,-2],[-20,0,-5,0,-2],[-16,0,-4,0,-1],[-12,0,-3,0,-1],[-8,0,-2,0,-1],[-5,0,-1,0,0],[-3,0,-1,0,0],[-2,0,0,0,0],[-1,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]];
const LQ_V=[[-62,-73,-88,-100,-104,-98,-86,-71,-53,-31,0,43,99,162,222,270,300,310,303,284,258,224,182,129,68,5,-54,-99,-128,-140,-141,-139,-136,-133,-128,-118,-102,-83,-68,-64,-72,-90,-113,-135,-149],[80,17,-79,-176,-234,-228,-161,-63,25,75,81,67,62,86,135,181,189,139,37,-83,-179,-222,-209,-164,-121,-102,-109,-116,-92,-21,91,209,292,312,270,192,117,72,59,58,38,-18,-102,-183,-224],[-250,-156,-72,-27,-18,-19,3,68,164,256,303,281,198,91,4,-34,-25,3,16,-9,-62,-113,-123,-72,28,139,217,233,190,117,54,27,31,39,17,-54,-159,-264,-323,-312,-236,-131,-41,7,13],[121,50,-65,-140,-116,6,166,273,267,148,-24,-157,-187,-109,18,112,110,12,-124,-210,-188,-56,119,250,271,178,31,-86,-106,-29,88,161,131,-1,-171,-290,-296,-186,-21,111,142,72,-45,-124,-106],[-116,-231,-233,-122,41,167,193,113,-15,-106,-97,9,156,254,240,118,-54,-184,-207,-121,17,122,129,38,-94,-181,-162,-36,133,256,268,168,13,-105,-126,-44,83,168,152,35,-122,-231,-228,-112,55]];
const INK_A=[[0,0,0,0],[-941,-81,-110,6],[-1880,-127,-203,9],[-2815,-139,-278,10],[-3744,-122,-337,9],[-4665,-79,-379,7],[-5573,-13,-407,4],[-6466,73,-420,2],[-7342,173,-421,-1],[-8195,284,-410,-4],[-9023,403,-389,-6],[-9823,524,-360,-7],[-10590,644,-322,-8],[-11323,759,-279,-8],[-12017,867,-232,-7],[-12671,963,-181,-6],[-13281,1044,-129,-4],[-13846,1108,-77,-2],[-14364,1152,-25,0],[-14832,1175,24,3],[-15251,1175,70,5],[-15619,1150,112,7],[-15936,1099,149,9],[-16202,1023,180,10],[-16417,922,204,10],[-16583,795,222,10],[-16701,643,233,9],[-16772,468,236,7],[-16798,271,231,4],[-16783,55,220,0],[-16727,-181,201,-4],[-16635,-432,174,-10],[-16509,-696,141,-17],[-16353,-972,102,-24],[-16170,-1256,57,-32],[-15964,-1545,6,-41],[-15739,-1837,-49,-50],[-15670,-1951,-65,-27],[-15688,-1962,-60,13],[-15696,-1971,-58,53],[-15696,-1978,-60,92]];
const INK_V=[[-76,-77,-77,-77,-77,-77,-77,-77,-76,-76,-76,-76,-75,-75,-74,-74,-75,-77,-82,-89,-96,-100,-100,-96,-90,-85,-85,-88,-91,-90,-84,-77,-72,-69,-68,-68,-68,-68,-68,-68,-68,-68,-68,-68,-68,-68,-69,-72,-78,-87,-88,-82,-75,-73,-73,-74,-75,-76,-77,-80,-83,-86,-88,-88,-86,-82,-78,-76,-75,-78,-84,-93,-101,-104,-100,-91,-83,-78,-75,-74,-74,-75,-75,-76,-77,-79,-82,-87,-94,-98,-96,-91,-83,-78,-74,-72,-70,-69,-68,-67,-67,-67,-67,-68,-68,-68,-68,-68,-68,-68,-68,-67,-66,-66,-66,-66,-66,-66,-67,-67,-68,-69,-70,-70,-70,-70,-70,-70,-70,-70,-71,-77,-86,-93,-94,-94,-98,-105,-108,-106,-99,-90,-83,-78,-75,-73,-72,-72,-71,-71,-73,-77,-85,-95,-98,-94,-85,-79,-77,-76],[-55,-51,-48,-45,-43,-40,-38,-35,-33,-30,-28,-26,-25,-23,-22,-17,-5,19,61,117,174,210,210,174,122,84,79,101,120,107,61,3,-42,-67,-78,-82,-83,-83,-83,-84,-84,-85,-86,-87,-89,-90,-88,-71,-21,42,49,-9,-62,-80,-80,-75,-68,-58,-42,-19,11,41,61,62,43,12,-20,-43,-49,-32,14,83,148,172,140,73,9,-33,-53,-60,-62,-61,-60,-57,-51,-38,-11,35,91,131,130,93,46,11,-8,-19,-27,-35,-42,-50,-56,-61,-64,-66,-67,-66,-65,-64,-64,-65,-66,-69,-73,-78,-83,-87,-91,-94,-95,-95,-94,-92,-89,-86,-84,-82,-81,-81,-82,-82,-73,-34,38,90,88,82,119,170,195,176,123,59,7,-26,-44,-53,-58,-63,-67,-69,-62,-32,29,99,126,85,15,-35,-55,-58],[14,0,-12,-25,-36,-48,-60,-72,-84,-98,-112,-125,-138,-150,-159,-164,-164,-159,-147,-129,-108,-88,-73,-64,-57,-48,-34,-18,-3,5,7,6,5,7,11,15,18,21,23,26,28,32,36,42,50,59,69,82,100,118,124,116,105,95,85,72,57,42,29,19,14,12,14,16,19,22,26,32,38,46,55,66,73,71,59,42,27,17,14,14,16,18,19,16,9,-2,-17,-34,-53,-76,-106,-140,-170,-191,-201,-201,-193,-177,-157,-134,-111,-90,-72,-60,-52,-50,-51,-54,-58,-60,-59,-53,-43,-29,-11,8,28,45,59,69,74,73,69,62,55,48,43,42,44,51,62,81,104,122,127,127,128,126,115,93,63,32,5,-14,-26,-29,-26,-18,-5,10,28,48,71,90,98,91,73,56,41,27],[-122,-125,-127,-126,-126,-124,-122,-119,-116,-110,-102,-93,-80,-65,-47,-26,-3,24,53,83,111,133,144,146,141,137,138,142,143,138,125,111,98,88,82,76,72,69,65,64,62,62,61,61,60,57,53,50,50,49,34,6,-22,-42,-58,-69,-75,-77,-73,-62,-48,-31,-16,-5,0,-1,-6,-12,-19,-25,-25,-21,-18,-19,-30,-45,-57,-64,-68,-71,-76,-84,-94,-108,-122,-135,-143,-144,-138,-126,-116,-104,-87,-62,-31,2,33,59,79,93,98,98,94,85,76,69,64,63,67,75,85,97,108,117,122,122,116,106,92,76,58,42,29,20,14,14,16,20,25,28,31,35,40,37,20,-1,-14,-23,-33,-47,-61,-71,-73,-66,-54,-38,-22,-8,0,5,4,3,4,2,-10,-35,-65,-90,-106,-116]];

const EC_REM = [1, 0.8697, 0.7513, 0.6442, 0.5477, 0.4614, 0.3847, 0.3169, 0.2577, 0.2063, 0.1623, 0.125, 0.0939, 0.0685, 0.0481, 0.0322, 0.0203, 0.0117, 0.006, 0.0026, 0.0008, 0];
const CT_SHIFT = [0, 0.03, 0.12, 0.29, 0.54, 0.87, 1.27, 1.74, 2.24, 2.75, 3.24, 3.72, 4.2, 4.71, 5.3, 6.07, 7.1].map((v) => v / 40);

/* --------------------------------- geometria da revelação ---------------------------------- */

type Shape =
  | { t: "c"; x: number; y: number; r: number }
  | { t: "p"; pts: number[] }
  | { t: "w"; ys: number[]; w: number; h: number }
  | { t: "g"; rects: number[] };
type Geo = { w: number; h: number; ox: number; oy: number };
type Plan = { shapes: Shape[]; easing: string; stepped: boolean };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
const f1 = (v: number) => Math.round(v * 10) / 10;

function farthest({ w, h, ox, oy }: Geo) {
  return Math.max(Math.hypot(ox, oy), Math.hypot(w - ox, oy), Math.hypot(ox, h - oy), Math.hypot(w - ox, h - oy));
}

function hash2(i: number, j: number) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function buildPlan(variant: ThemeSwapVariant, g: Geo): Plan {
  const { w, h, ox, oy } = g;
  const far = farthest(g);
  const easing = EASING[variant];
  if (variant === "circle") {
    return { shapes: [{ t: "c", x: ox, y: oy, r: 0 }, { t: "c", x: ox, y: oy, r: far }], easing, stepped: false };
  }
  if (variant === "liquid") {
    const shapes: Shape[] = LQ_BASE.map((b, k) => {
      const ys: number[] = [];
      for (let i = 0; i < 45; i++) {
        let d = 0;
        for (let r = 0; r < 5; r++) d += (LQ_A[k][r] / 1000) * (LQ_V[r][i] / 1000);
        ys.push(h * (b / 10000 + d));
      }
      return { t: "w", ys, w, h };
    });
    return { shapes, easing, stepped: false };
  }
  if (variant === "eclipse") {
    const r0 = 0.42 * w;
    const r1 = far * 1.005;
    const sx = 1.00625 * w;
    const sy = -0.168 * h;
    const shapes: Shape[] = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      if (u <= 0.5) {
        const v = (u / 0.5) * 20;
        const i = Math.min(20, Math.floor(v));
        const rem = EC_REM[i] + (EC_REM[i + 1] - EC_REM[i]) * (v - i);
        shapes.push({ t: "c", x: ox + sx * rem, y: oy + sy * rem, r: r0 });
      } else {
        shapes.push({ t: "c", x: ox, y: oy, r: r0 + (r1 - r0) * smooth((u - 0.5) / 0.5) });
      }
    }
    return { shapes, easing, stepped: false };
  }
  if (variant === "curtain") {
    const cx = w / 2;
    const m = 0.0625 * w;
    const shapes: Shape[] = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      const left: number[] = [];
      const right: number[] = [];
      for (let i = 0; i <= 16; i++) {
        const p = smooth((u - CT_SHIFT[i]) / 0.8);
        const y = (h * i) / 16;
        left.push(cx - (cx + m) * p, y);
        right.push(cx + (w - cx + m) * p, y);
      }
      const pts = left.slice();
      for (let i = 16; i >= 0; i--) pts.push(right[i * 2], right[i * 2 + 1]);
      shapes.push({ t: "p", pts });
    }
    return { shapes, easing, stepped: false };
  }
  if (variant === "ink") {
    const shapes: Shape[] = [];
    for (let k = 0; k < INK_A.length; k++) {
      const pts: number[] = [];
      for (let j = 0; j < 160; j++) {
        let r = 0;
        for (let q = 0; q < 4; q++) r += (INK_A[k][q] / 1000) * (INK_V[q][j] / 1000);
        const a = (j / 160) * Math.PI * 2;
        pts.push(ox + far * r * Math.cos(a), oy + far * r * Math.sin(a));
      }
      shapes.push({ t: "p", pts });
    }
    return { shapes, easing, stepped: false };
  }
  // pixel
  const cell = Math.max(8, w / 21.33);
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const oi = Math.min(cols - 1, Math.max(0, Math.floor(ox / cell)));
  const oj = Math.min(rows - 1, Math.max(0, Math.floor(oy / cell)));
  let dmax = 0;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) dmax = Math.max(dmax, Math.hypot(i - oi, j - oj));
  const kStep = (1.55 * 13.9) / Math.max(1, dmax);
  const delays: number[] = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) delays.push(2 + kStep * Math.hypot(i - oi, j - oj) + (hash2(i, j) - 0.5) * 3.46);
  const shapes: Shape[] = [];
  for (let f = 0; f <= 32; f++) {
    const rects: number[] = [];
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const e = (f - delays[i * rows + j]) / 5.5;
        const lvl = f < delays[i * rows + j] ? 0 : Math.min(1, Math.max(0.25, Math.ceil(e * 4) / 4));
        if (lvl <= 0) continue;
        const s = lvl >= 1 ? cell + 1 : cell * lvl;
        const cx = (i + 0.5) * cell;
        const cy = (j + 0.5) * cell;
        rects.push(f1(cx - s / 2), f1(cy - s / 2), f1(s), f1(s));
      }
    }
    shapes.push({ t: "g", rects });
  }
  return { shapes, easing: "steps(1, end)", stepped: true };
}

function clipOf(s: Shape): string {
  if (s.t === "c") return `circle(${f1(s.r)}px at ${f1(s.x)}px ${f1(s.y)}px)`;
  if (s.t === "p") {
    const out: string[] = [];
    for (let i = 0; i < s.pts.length; i += 2) out.push(`${f1(s.pts[i])}px ${f1(s.pts[i + 1])}px`);
    return `polygon(${out.join(",")})`;
  }
  if (s.t === "w") {
    const n = s.ys.length;
    let d = `M 0 ${f1(s.h * 1.5)}`;
    for (let i = 0; i < n; i++) d += ` L ${f1((s.w * i) / (n - 1))} ${f1(s.ys[i])}`;
    return `path('${d} L ${f1(s.w)} ${f1(s.h * 1.5)} Z')`;
  }
  if (s.rects.length === 0) return "path('M0 0Z')";
  let d = "";
  for (let i = 0; i < s.rects.length; i += 4) d += `M${s.rects[i]} ${s.rects[i + 1]}h${s.rects[i + 2]}v${s.rects[i + 3]}h-${s.rects[i + 2]}Z`;
  return `path('${d}')`;
}

function covers(s: Shape, x: number, y: number): boolean {
  if (s.t === "c") return Math.hypot(x - s.x, y - s.y) <= s.r;
  if (s.t === "w") {
    const n = s.ys.length;
    const f = clamp01(x / s.w) * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    return y >= s.ys[i] + (s.ys[i + 1] - s.ys[i]) * (f - i);
  }
  if (s.t === "g") {
    for (let i = 0; i < s.rects.length; i += 4) if (x >= s.rects[i] && x <= s.rects[i] + s.rects[i + 2] && y >= s.rects[i + 1] && y <= s.rects[i + 1] + s.rects[i + 3]) return true;
    return false;
  }
  let inside = false;
  const p = s.pts;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside;
  }
  return inside;
}

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = ((ax * t + bx) * t + cx) * t - x;
      const d = (3 * ax * t + 2 * bx) * t + cx;
      if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    t = clamp01(t);
    return ((ay * t + by) * t + cy) * t;
  };
}

/** Tempo (ms) em que a revelação passa a cobrir o ponto. */
function coverTime(plan: Plan, duration: number, x: number, y: number, variant: ThemeSwapVariant) {
  const n = plan.shapes.length;
  const m = /cubic-bezier\(([^)]+)\)/.exec(plan.easing);
  const ease = m ? bezier(...(m[1].split(",").map(Number) as [number, number, number, number])) : (v: number) => v;
  for (let i = 0; i < n; i++) {
    if (!covers(plan.shapes[i], x, y)) continue;
    const u = i / (n - 1);
    if (i === 0) return 0;
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 20; k++) {
      const mid = (lo + hi) / 2;
      if (ease(mid) < u) lo = mid;
      else hi = mid;
    }
    return (variant === "circle" ? 0 : (lo + hi) / 2) * duration;
  }
  return duration;
}

/* ------------------------------------------------ motor da troca ------------------------------------------------ */

const STYLE_ID = "reluz-theme-swap-style";
type SwapEvent = { source: HTMLElement | null; scope: HTMLElement; plan: Plan; duration: number; variant: ThemeSwapVariant; start: number; rect: DOMRect; k: number };
const listeners = new Set<(e: SwapEvent) => void>();

function applyDefault(target: HTMLElement, theme: ThemeName) {
  target.setAttribute("data-theme", theme);
  target.classList.toggle("dark", theme === "dark");
  target.style.colorScheme = theme;
}

function readTheme(target: HTMLElement): ThemeName {
  return target.getAttribute("data-theme") === "dark" || target.classList.contains("dark") ? "dark" : "light";
}

function reduced() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent =
    "::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}:root.reluz-swapping,:root.reluz-swapping *{transition:none!important}";
  document.head.appendChild(s);
}

async function swapPage(variant: ThemeSwapVariant, duration: number, origin: { x: number; y: number }, next: ThemeName, apply: (t: ThemeName) => void) {
  const root = document.documentElement;
  const start = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } }).startViewTransition;
  if (!start || reduced()) {
    apply(next);
    return;
  }
  ensureStyle();
  const plan = buildPlan(variant, { w: window.innerWidth, h: window.innerHeight, ox: origin.x, oy: origin.y });
  root.classList.add("reluz-swapping");
  const vt = start.call(document, () => apply(next));
  try {
    await vt.ready;
    const frames = plan.shapes.map((s) => (plan.stepped ? { clipPath: clipOf(s), easing: "steps(1, end)" } : { clipPath: clipOf(s) }));
    root.animate(frames, { duration, easing: plan.stepped ? "linear" : plan.easing, pseudoElement: "::view-transition-new(root)" });
    if (variant === "eclipse") {
      root.animate([{ filter: "brightness(1)" }, { filter: "brightness(0.55)", offset: 0.55 }, { filter: "brightness(0.55)" }], { duration, pseudoElement: "::view-transition-old(root)" });
    }
    await vt.finished;
  } catch {
    /* a troca já foi aplicada pelo callback */
  } finally {
    root.classList.remove("reluz-swapping");
  }
}

async function swapScoped(
  scope: HTMLElement,
  variant: ThemeSwapVariant,
  duration: number,
  origin: { x: number; y: number },
  next: ThemeName,
  apply: (t: ThemeName) => void,
  source: HTMLElement | null,
) {
  if (reduced()) {
    apply(next);
    return;
  }
  const rect = scope.getBoundingClientRect();
  // escala de um ancestral com transform: o rect vem em tela, o plano e o clone são em unidades de layout
  const k = scope.offsetWidth ? rect.width / scope.offsetWidth : 1;
  const lw = rect.width / k;
  const lh = rect.height / k;
  const cs = getComputedStyle(scope);
  const restorePos = cs.position === "static";
  if (restorePos) scope.style.position = "relative";
  const bl = parseFloat(cs.borderLeftWidth) || 0;
  const bt = parseFloat(cs.borderTopWidth) || 0;
  const plan = buildPlan(variant, { w: lw, h: lh, ox: (origin.x - rect.left) / k, oy: (origin.y - rect.top) / k });
  const clone = scope.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  clone.querySelectorAll("[data-reluz-swap-overlay]").forEach((n) => n.remove());
  clone.querySelectorAll("[data-reluz-swap-btn]").forEach((n) => ((n as HTMLElement).style.visibility = "hidden"));
  clone.removeAttribute("id");
  applyDefault(clone, next);
  clone.setAttribute("data-reluz-swap-overlay", "");
  clone.setAttribute("aria-hidden", "true");
  clone.setAttribute("inert", "");
  Object.assign(clone.style, {
    position: "absolute",
    left: `${-bl}px`,
    top: `${-bt}px`,
    right: "auto",
    bottom: "auto",
    width: `${lw}px`,
    height: `${lh}px`,
    margin: "0",
    borderColor: "transparent",
    pointerEvents: "none",
    zIndex: "900",
    clipPath: clipOf(plan.shapes[0]),
    transform: "none",
    transition: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  let shade: HTMLElement | null = null;
  if (variant === "eclipse") {
    shade = document.createElement("div");
    shade.setAttribute("data-reluz-swap-overlay", "");
    shade.setAttribute("aria-hidden", "true");
    Object.assign(shade.style, { position: "absolute", left: `${-bl}px`, top: `${-bt}px`, width: `${lw}px`, height: `${lh}px`, background: "#000", opacity: "0", pointerEvents: "none", zIndex: "899", borderRadius: cs.borderRadius });
    scope.appendChild(shade);
  }
  scope.appendChild(clone);
  const ev: SwapEvent = { source, scope, plan, duration, variant, start: performance.now(), rect, k };
  listeners.forEach((l) => l(ev));
  const frames = plan.shapes.map((s) => (plan.stepped ? { clipPath: clipOf(s), easing: "steps(1, end)" } : { clipPath: clipOf(s) }));
  const anim = clone.animate(frames, { duration, easing: plan.stepped ? "linear" : plan.easing, fill: "forwards" });
  const shadeAnim = shade?.animate([{ opacity: 0 }, { opacity: 0.45, offset: 0.55 }, { opacity: 0.45 }], { duration, fill: "forwards" });
  try {
    await anim.finished;
  } catch {
    /* cancelada */
  }
  apply(next);
  await new Promise<void>((r) => requestAnimationFrame(() => r()));
  anim.cancel();
  shadeAnim?.cancel();
  clone.remove();
  shade?.remove();
  if (restorePos) scope.style.position = "";
}

/* -------------------------------------------------------- ícones -------------------------------------------------------- */

/** Resposta ao degrau de uma mola subamortecida (massa 1), de 0 a 1. */
function spring(t: number, k: number, c: number) {
  if (t <= 0) return 0;
  const s = t / 1000;
  const w0 = Math.sqrt(k);
  const z = c / (2 * w0);
  if (z >= 1) return 1 - Math.exp(-w0 * s) * (1 + w0 * s);
  const wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * s) * (Math.cos(wd * s) + ((z * w0) / wd) * Math.sin(wd * s));
}

/** p vai de 0 (tema claro) a 1 (escuro); `to` é o destino e `t` os ms desde o começo da troca. */
function chan(to: 0 | 1, t: number, k: number, c: number, delay = 0) {
  const v = spring(t - delay, k, c);
  return to === 1 ? v : 1 - v;
}

type IconProps = { to: 0 | 1; t: number; dark: boolean; uid: string };
const tr = (cx: number, cy: number, rot: number, sc: number, tx = 0, ty = 0, sx = sc) =>
  `translate(${cx + tx} ${cy + ty}) rotate(${rot}) scale(${sx} ${sc}) translate(${-cx} ${-cy})`;
const nn = (v: number) => (v < 0 ? 0 : v);
const ray = (cx: number, cy: number, r1: number, r2: number, n: number, i: number) => {
  const a = (i / n) * Math.PI * 2;
  return { x1: cx + r1 * Math.cos(a), y1: cy + r1 * Math.sin(a), x2: cx + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a) };
};

function CircleIcon({ to, t }: IconProps) {
  const p = chan(to, t, 260, 16);
  const pr = chan(to, t, 260, 16, to === 1 ? 0 : 60);
  const s1 = chan(to, t, 260, 16, to === 1 ? 170 : 0);
  const s2 = chan(to, t, 260, 16, to === 1 ? 270 : 40);
  const op = (v: number) => clamp01(v);
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden style={{ overflow: "visible" }}>
      <g transform={tr(12, 12, 90 * p, 1 - 0.7 * p)} opacity={op(1 - p)}>
        <circle cx="12" cy="12" r="4.6" fill="currentColor" />
        {Array.from({ length: 8 }, (_, i) => {
          const r = ray(12, 12, 7.6, 9.9, 8, i);
          return <line key={i} {...r} stroke="currentColor" strokeWidth="2" strokeLinecap="round" pathLength={1} strokeDasharray={`${nn(1 - pr)} 1`} />;
        })}
      </g>
      <path d="M20.2 14.4A8.4 8.4 0 1 1 9.6 3.8a6.6 6.6 0 0 0 10.6 10.6Z" fill="currentColor" transform={tr(12, 12, -90 * (1 - p), 0.3 + 0.7 * p)} opacity={op(p)} />
      <path d="M19 2.04Q19 4.6 21.56 4.6Q19 4.6 19 7.16Q19 4.6 16.44 4.6Q19 4.6 19 2.04Z" fill="currentColor" transform={tr(19, 4.6, -90 * (1 - s1), nn(s1))} opacity={op(s1)} />
      <path d="M22 7.4Q22 9 23.6 9Q22 9 22 10.6Q22 9 20.4 9Q22 9 22 7.4Z" fill="currentColor" transform={tr(22, 9, -90 * (1 - s2), nn(s2))} opacity={op(s2)} />
    </svg>
  );
}

const DROP = "M12 2.6c3.4 4.2 6.4 7.6 6.4 11.3a6.4 6.4 0 0 1-12.8 0c0-3.7 3-7.1 6.4-11.3Z";
function LiquidIcon({ to, t, dark, uid, wave }: IconProps & { wave: number }) {
  const lv = chan(to, t, 140, 12, 10);
  const hl = chan(to, t, 420, 24, to === 1 ? 200 : 260);
  const level = 8 + 7.5 * lv;
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden>
      <defs>
        <clipPath id={`${uid}-d`}>
          <path d={DROP} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}-d)`}>
        <g transform={`translate(0 ${level})`}>
          <path
            d="M-24 0 Q-21 -1.8 -18 0 T-12 0 T-6 0 T0 0 T6 0 T12 0 T18 0 T24 0 T30 0 T36 0 T42 0 T48 0 V30 H-24 Z"
            fill="currentColor"
            transform={`translate(${wave} 0)`}
          />
        </g>
      </g>
      <path d={DROP} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9.2 14.6a3 3 0 0 0 2.4 2.5" fill="none" stroke={dark ? "#17171a" : "#ffffff"} strokeWidth="1.4" strokeLinecap="round" opacity={0.9 * clamp01(1 - hl)} />
    </svg>
  );
}

function EclipseIcon({ to, t, uid }: IconProps) {
  const p = chan(to, t, 260, 24);
  const py = chan(to, t, 300, 28);
  const rot = chan(to, t, 350, 20);
  const pr = to === 1 ? chan(to, t, 260, 24) : chan(to, t, 140, 16, 90);
  const cx = 26 - 12.6 * p;
  const cy = 4 + 6.6 * py;
  const dash = nn(1 - pr);
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden style={{ overflow: "visible" }}>
      <defs>
        <mask id={`${uid}-m`}>
          <rect x="-6" y="-6" width="36" height="36" fill="#fff" />
          <circle r="5.6" fill="#000" cx={cx} cy={cy} />
        </mask>
      </defs>
      <g transform={tr(12, 12, 45 * rot, 1)} opacity={dash > 0.03 ? 1 : 0}>
        {Array.from({ length: 8 }, (_, i) => {
          const r = ray(12, 12, 8, 10.4, 8, i);
          return <line key={i} {...r} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" pathLength={1} strokeDasharray={`${dash} 1`} />;
        })}
      </g>
      <circle cx="12" cy="12" r={4.6 + 1.8 * p} fill="currentColor" mask={`url(#${uid}-m)`} />
      <circle cx="12" cy="12" r="7.4" fill="none" stroke="currentColor" strokeWidth="0.8" transform={tr(12, 12, 0, 0.6 + 0.4 * p)} opacity={0.35 * clamp01(p)} />
    </svg>
  );
}

function CurtainIcon({ to, t, dark }: IconProps) {
  const closeP = to === 1 ? spring(t - 40, 300, 28) : spring(t - 40, 300, 28);
  const openP = spring(t - 410, 180, 18);
  const c = clamp01(closeP) * (1 - clamp01(openP));
  const swapped = t >= 330;
  const showDark = (to === 1) === swapped ? true : false;
  const pop = spring(t - 330, 260, 16);
  const stroke = dark ? "#17171a" : "#ffffff";
  const sx = 0.5 + 0.5 * c;
  const tl = -5.6 * (1 - c);
  const iconDark = to === 1 ? swapped : !swapped;
  void showDark;
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden>
      <g transform={swapped ? tr(12, 13, 0, 0.55 + 0.45 * pop) : undefined} opacity={swapped ? clamp01(pop * 2) : 1}>
        {iconDark ? (
          <path d="M15.6 16.2A5 5 0 1 1 9.6 9.2a4 4 0 0 0 6 7Z" fill="currentColor" />
        ) : (
          <g fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <circle cx="12" cy="13.4" r="3.2" stroke="none" />
            <path d="M12 7.6v1.1M12 18.1v1.1M6.2 13.4h1.1M16.7 13.4h1.1M7.9 9.3l.8.8M15.3 16.7l.8.8M16.1 9.3l-.8.8M8.7 16.7l-.8.8" fill="none" />
          </g>
        )}
      </g>
      <g transform={`translate(${3.4 + tl} 5.6) scale(${sx} 1) translate(-3.4 -5.6)`}>
        <path d="M3.4 5.6H12V20.2c-1.5.5-2.8.4-4-.4-.7-1.9-.3-4.5.9-6.8-1.9 1.5-3.6 4.3-4.2 7.2H3.4Z" fill="currentColor" />
        <path d="M6.2 6v6.4M9 6v5.2" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
      </g>
      <g transform={`translate(${20.6 - tl} 5.6) scale(${sx} 1) translate(-20.6 -5.6)`}>
        <path d="M12 5.6h8.6v14.6h-1.3c-.6-2.9-2.3-5.7-4.2-7.2 1.2 2.3 1.6 4.9.9 6.8-1.2.8-2.5.9-4 .4Z" fill="currentColor" />
        <path d="M15 6v5.2M17.8 6v6.4" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
      </g>
      <path d="M2.4 4.4h19.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M3.4 5.2c1.4 1.4 2.9 1.4 4.3 0 1.4 1.4 2.9 1.4 4.3 0 1.4 1.4 2.9 1.4 4.3 0 1.4 1.4 2.9 1.4 4.3 0" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

const INK_SPLAT =
  "M22.28 12L19.82 13.79L18.81 15.28L18.23 16.97L16.8 18.02L15.46 19.18L13.21 17.3L12 18.52L10.32 19.35L8.8 18.65L6.21 19.26L5.34 17.31L4.24 15.74L5.12 13.57L6.08 12L4.03 10.18L5.84 9.03L6.98 7.99L7.82 6.76L8.43 4.58L9.61 1.51L12 4.12L13.53 5.31L15.05 5.67L16.31 6.6L18.01 7.21L17.22 9.49L19.16 10.37Z";
const INK_DROP = "M12 1.5c1.5 2 2.6 3.4 2.6 4.9a2.6 2.6 0 0 1-5.2 0c0-1.5 1.1-2.9 2.6-4.9Z";
/** r, destino x/y (em unidades do viewBox) de cada gota que escapa. */
const INK_DOTS = [
  { r: 1.2, x: 9.21, y: -5.03 },
  { r: 0.8, x: 6.84, y: 8.62 },
  { r: 1, x: -5.89, y: 8.08 },
  { r: 0.7, x: -11.12, y: -2.94 },
  { r: 1.1, x: -1.14, y: -10.14 },
];
/** interpola uma tabela [t, v...] linearmente */
function track(t: number, rows: number[][], col: number) {
  if (t <= rows[0][0]) return rows[0][col];
  for (let i = 1; i < rows.length; i++) {
    if (t <= rows[i][0]) {
      const k = (t - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]);
      return rows[i - 1][col] + (rows[i][col] - rows[i - 1][col]) * k;
    }
  }
  return rows[rows.length - 1][col];
}
const INK_OUT_SCALE = [[0, 1], [260, 1], [320, 0.91], [380, 0.65], [420, 0.55], [1000, 0.5]];
const INK_OUT_OP = [[0, 1], [215, 1], [260, 0.78], [320, 0.41], [380, 0]];
const INK_SPLAT_T = [[330, 0, 1, -10], [350, 0.16, 1, -8], [420, 0.88, 1, -5], [440, 1.04, 1, -4], [500, 1.19, 1, -2], [560, 1.25, 1, 0], [640, 1.18, 0.68, 4], [740, 1.11, 0.36, 8], [900, 0.83, 0.12, 11], [1100, 0.02, 0, 20]];
const INK_DOT_T = [[340, 0, 0.4, 1], [350, 0.03, 0.435, 1], [420, 0.415, 0.81, 0.53], [440, 0.505, 0.87, 0.46], [520, 0.74, 0.97, 0.22], [600, 0.87, 1, 0.1], [700, 0.95, 0.77, 0.02], [850, 0.995, 0.61, 0], [1100, 1, 0.6, 0]];

function InkIcon({ to, t }: IconProps) {
  const sunOut = to === 1;
  const outRot = sunOut ? 30 * Math.pow(clamp01(t / 140), 2.4) : 0;
  const outScale = track(t, INK_OUT_SCALE, 1);
  const outOp = track(t, INK_OUT_OP, 1);
  const inP = spring(t - 600, 300, 17);
  const inOp = clamp01((t - 540) / 160);
  const dropY = Math.min(5, -14 + 0.000225 * t * t);
  const dropS = t < 320 ? 1.3 - 0.001 * t : Math.max(0.2, 0.98 - (t - 320) * 0.013);
  const dropOp = t < 300 ? 1 : clamp01(1 - (t - 300) / 80);
  const sx = track(t, INK_SPLAT_T, 1);
  const so = track(t, INK_SPLAT_T, 2);
  const sr = track(t, INK_SPLAT_T, 3);
  const sun = (
    <g fill="currentColor" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" stroke="none" />
      <path d="M12 3.2v1.6M12 19.2v1.6M3.2 12h1.6M19.2 12h1.6M5.8 5.8l1.1 1.1M17.1 17.1l1.1 1.1M18.2 5.8l-1.1 1.1M6.9 17.1l-1.1 1.1" fill="none" />
    </g>
  );
  const moon = <path d="M19.4 14.6A7.6 7.6 0 1 1 9.4 4.6a6 6 0 0 0 10 10Z" fill="currentColor" />;
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden style={{ overflow: "visible" }}>
      <g transform={tr(12, 12, outRot, outScale)} opacity={outOp}>
        {sunOut ? sun : moon}
      </g>
      <g transform={tr(12, 12, -50 * (1 - inP), 0.2 + 0.8 * inP)} opacity={inOp}>
        {sunOut ? moon : sun}
      </g>
      {dropOp > 0 ? <path d={INK_DROP} fill="currentColor" opacity={dropOp} transform={`translate(0 ${dropY}) translate(12 4.95) scale(1 ${dropS}) translate(-12 -4.95)`} /> : null}
      {so > 0.001 && sx > 0.001 ? <path d={INK_SPLAT} fill="currentColor" opacity={so} transform={tr(12, 11.7, sr, sx)} /> : null}
      {INK_DOTS.map((d, i) => {
        const p = track(t, INK_DOT_T, 1);
        const o = track(t, INK_DOT_T, 3);
        if (o <= 0.001 || t < 330) return null;
        const sc = track(t, INK_DOT_T, 2);
        return <circle key={i} cx={12 + d.x * p} cy={12 + d.y * p} r={d.r * sc} fill="currentColor" opacity={o} />;
      })}
    </svg>
  );
}

const SUN_PX = ["...##...", ".#....#.", "...##...", "#.####.#", "#.####.#", "...##...", ".#....#.", "...##..."];
const MOON_PX = ["..####..", ".###....", "###.....", "###.....", "###.....", "###.....", ".###....", "..####.."];

function PixelIcon({ to, t }: IconProps) {
  const cells: ReactElement[] = [];
  const base = to === 1 ? SUN_PX : MOON_PX;
  const dest = to === 1 ? MOON_PX : SUN_PX;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const a = base[r][c] === "#";
      const b = dest[r][c] === "#";
      if (!a && !b) continue;
      let o = 1;
      let s = 1;
      if (a !== b) {
        const m = r + c;
        const start = Math.max(0, m - 2) * 33;
        const tt = t - start;
        const ramp = clamp01(tt / 150);
        const sramp = clamp01((tt - 50) / 150);
        const e = (v: number) => 1 - (1 - v) * (1 - v);
        if (b) {
          o = e(ramp);
          s = 0.2 + 0.8 * e(sramp);
        } else {
          o = 1 - e(ramp);
          s = 1 - 0.8 * e(sramp);
        }
      }
      if (o <= 0.004) continue;
      cells.push(<rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="currentColor" opacity={o} transform={`translate(${c + 0.5} ${r + 0.5}) scale(${s}) translate(${-c - 0.5} ${-r - 0.5})`} />);
    }
  }
  return (
    <svg viewBox="0 0 8 8" width="100%" height="100%" aria-hidden shapeRendering="crispEdges">
      {cells}
    </svg>
  );
}

const ICON_END: Record<ThemeSwapVariant, number> = { circle: 1100, liquid: 900, eclipse: 1000, curtain: 1000, ink: 1100, pixel: 650 };

/* ---------------------------------------------------- componente ---------------------------------------------------- */

const LIGHT = { bg: "#ffffff", fg: "#0b0b0c", border: "rgba(0,0,0,0.1)" };
const DARK = { bg: "#17171a", fg: "#f5f5f7", border: "rgba(255,255,255,0.1)" };

function resolveScope(scope: ThemeSwapProps["scope"]): HTMLElement | null {
  if (!scope || scope === "page") return null;
  if (scope instanceof HTMLElement) return scope;
  return scope.current;
}

export function ThemeSwap({ variant = "circle", theme, onThemeChange, apply, duration, size = 40, scope = "page", className, style }: ThemeSwapProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const btnRef = useRef<HTMLButtonElement>(null);
  const [inner, setInner] = useState<ThemeName>("light");
  const current = theme ?? inner;
  // tema que o botão exibe (no modo escopo só vira quando a revelação alcança o botão)
  const [shown, setShown] = useState<ThemeName>(current);
  const [clock, setClock] = useState({ t: Infinity, to: (current === "dark" ? 1 : 0) as 0 | 1 });
  const busy = useRef(false);
  const raf = useRef(0);
  const [wave, setWave] = useState(0);
  const shownRef = useRef<ThemeName>(current);
  const show = (t: ThemeName) => {
    shownRef.current = t;
    setShown(t);
  };
  const [hover, setHover] = useState(false);
  const [press, setPress] = useState(false);
  const lastCurrent = useRef(current);
  const timers = useRef<number[]>([]);

  const startIcon = (to: 0 | 1, ff = 0) => {
    cancelAnimationFrame(raf.current);
    if (reduced()) {
      setClock({ t: Infinity, to });
      return;
    }
    const t0 = performance.now() - ff;
    const end = ICON_END[variant];
    const loop = () => {
      const t = performance.now() - t0;
      if (t >= end) {
        setClock({ t: Infinity, to });
        return;
      }
      setClock({ t, to });
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  };

  // lê o tema do alvo quando o componente não é controlado
  useLayoutEffect(() => {
    if (theme !== undefined) return;
    const target = resolveScope(scope) ?? document.documentElement;
    const sync = () => {
      const t = readTheme(target);
      setInner((p) => (p === t ? p : t));
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(target, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => mo.disconnect();
  }, [theme, scope]);

  // mudança de tema que não veio do clique daqui (controle externo ou outro botão no mesmo escopo): troca o ícone sem esperar
  useEffect(() => {
    if (lastCurrent.current === current) return;
    lastCurrent.current = current;
    if (busy.current) return;
    show(current);
    startIcon(current === "dark" ? 1 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  // outros botões no mesmo escopo acompanham a revelação: trocam quando a frente alcança o centro deles
  useEffect(() => {
    const onSwap = (e: SwapEvent) => {
      const el = btnRef.current;
      if (!el || e.source === el || e.scope !== resolveScope(scope)) return;
      const r = el.getBoundingClientRect();
      const x = (r.left + r.width / 2 - e.rect.left) / e.k;
      const y = (r.top + r.height / 2 - e.rect.top) / e.k;
      busy.current = true;
      const when = coverTime(e.plan, e.duration, x, y, e.variant);
      const id = window.setTimeout(() => {
        const nextT: ThemeName = shownRef.current === "dark" ? "light" : "dark";
        show(nextT);
        startIcon(nextT === "dark" ? 1 : 0, 0);
        busy.current = false;
      }, Math.max(0, when - (performance.now() - e.start)));
      timers.current.push(id);
    };
    listeners.add(onSwap);
    const ts = timers.current;
    return () => {
      listeners.delete(onSwap);
      ts.forEach((id) => clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, variant]);

  // onda do líquido, sempre em movimento (pausa fora da tela e com movimento reduzido)
  useEffect(() => {
    if (variant !== "liquid" || reduced()) return;
    let id = 0;
    let visible = true;
    const t0 = performance.now();
    const loop = () => {
      if (visible) setWave((((performance.now() - t0) * 8.57) / 1000) % 12);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    if (btnRef.current) io.observe(btnRef.current);
    return () => {
      cancelAnimationFrame(id);
      io.disconnect();
    };
  }, [variant]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const click = () => {
    if (busy.current) return;
    const next: ThemeName = current === "dark" ? "light" : "dark";
    const el = btnRef.current;
    const rect = el?.getBoundingClientRect();
    const origin = rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
    const sc = resolveScope(scope);
    const ms = duration && duration > 0 ? duration : DEFAULT_MS[variant];
    const applyFn = apply ?? ((t: ThemeName) => applyDefault(sc ?? document.documentElement, t));
    onThemeChange?.(next);
    if (theme === undefined) setInner(next);
    const to: 0 | 1 = next === "dark" ? 1 : 0;
    busy.current = true;
    const free = () => {
      busy.current = false;
    };
    if (!sc) {
      show(next);
      startIcon(to);
      void swapPage(variant, ms, origin, next, applyFn).finally(free);
      return;
    }
    // modo escopo: o botão continua mostrando o tema antigo até a revelação alcançá-lo
    lastCurrent.current = next;
    const rectS = sc.getBoundingClientRect();
    const ks = sc.offsetWidth ? rectS.width / sc.offsetWidth : 1; // escala de um ancestral com transform
    const ox = (origin.x - rectS.left) / ks;
    const oy = (origin.y - rectS.top) / ks;
    const plan = buildPlan(variant, { w: rectS.width / ks, h: rectS.height / ks, ox, oy });
    const when = reduced() ? 0 : coverTime(plan, ms, ox, oy, variant);
    el?.style.setProperty("position", "relative");
    const id = window.setTimeout(() => {
      show(next);
      startIcon(to, when);
    }, Math.max(0, when));
    timers.current.push(id);
    void swapScoped(sc, variant, ms, origin, next, applyFn, el).finally(free);
  };

  const pal = shown === "dark" ? DARK : LIGHT;
  const dark = shown === "dark";
  const iconSize = size * ICON_RATIO[variant];
  const to = clock.to;
  const t = clock.t === Infinity ? 99999 : clock.t;
  // em repouso o ícone mostra o estado do tema exibido; durante a troca, o roteiro da animação
  const resting = clock.t === Infinity;
  const iconTo: 0 | 1 = resting ? (dark ? 1 : 0) : to;
  const props: IconProps = { to: iconTo, t, dark, uid };
  const icon =
    variant === "circle" ? <CircleIcon {...props} /> :
    variant === "liquid" ? <LiquidIcon {...props} wave={wave} /> :
    variant === "eclipse" ? <EclipseIcon {...props} /> :
    variant === "curtain" ? <CurtainIcon {...props} /> :
    variant === "ink" ? <InkIcon {...props} /> :
    <PixelIcon {...props} />;

  const transform = press ? "scale(0.94)" : hover ? (variant === "pixel" ? "scale(1.06)" : "scale(1.06) rotate(-8deg)") : "none";
  return (
    <button
      ref={btnRef}
      type="button"
      data-reluz-swap-btn=""
      aria-label={current === "dark" ? "Mudar para o tema claro" : "Mudar para o tema escuro"}
      title={current === "dark" ? "Mudar para o tema claro" : "Mudar para o tema escuro"}
      onClick={click}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => {
        setHover(false);
        setPress(false);
      }}
      onPointerDown={() => setPress(true)}
      onPointerUp={() => setPress(false)}
      className={className}
      style={{
        position: "relative",
        zIndex: 1000,
        width: size,
        height: size,
        borderRadius: variant === "pixel" ? Math.round(size * 0.2) : "50%",
        border: `1px solid ${pal.border}`,
        background: pal.bg,
        color: pal.fg,
        display: "grid",
        placeItems: "center",
        padding: 0,
        cursor: "pointer",
        overflow: variant === "circle" || variant === "liquid" ? "visible" : "hidden",
        transform,
        transition: "transform .28s cubic-bezier(.34,1.56,.64,1), outline-offset .15s",
        imageRendering: variant === "pixel" ? "pixelated" : undefined,
        ...style,
      }}
    >
      <span style={{ display: "block", width: iconSize, height: iconSize }}>{icon}</span>
    </button>
  );
}
