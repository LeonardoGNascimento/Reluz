"use client";

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from "react";

/* ------------------------------------------------------------------ */
/* Tipos públicos                                                      */
/* ------------------------------------------------------------------ */

/** Ponto em px (número) ou % do palco ("40%"). */
export type PointerPoint = { x: number | string; y: number | string };

/**
 * Alvo de um passo: seletor CSS, elemento, `{ target, x, y }` (frações 0 a 1 do elemento)
 * ou `{ x, y }` em px ou % do palco.
 */
export type PointerTarget = string | Element | PointerPoint | { target: string | Element; x?: number; y?: number };

export type CursorStep =
  | { action: "enter"; at?: PointerTarget }
  | { action: "leave" }
  | { action: "move"; target: PointerTarget }
  | { action: "hover"; target: PointerTarget }
  | { action: "click"; target: PointerTarget }
  | { action: "drag"; from: PointerTarget; to: PointerTarget }
  | { action: "select"; target: string | Element; start?: number; end?: number }
  | { action: "marquee"; from: PointerTarget; to: PointerTarget; items?: string }
  | { action: "type"; target: string | Element; text: string; interval?: number }
  | { action: "say"; text: string; duration?: number; at?: PointerTarget }
  | { action: "wait"; duration: number }
  | { action: "clear" }
  | { action: "call"; fn: () => void };

export type CursorConfig = {
  id: string;
  name: string;
  color: string;
  /** Cor do texto do rótulo (padrão branco). */
  textColor?: string;
  /** Onde o cursor começa e volta a cada ciclo. */
  start?: PointerPoint;
  script?: CursorStep[];
};

export type CursorMotion = {
  /** Tempo mínimo de um movimento, em ms. */
  reachTime?: number;
  /** Quanto a distância alonga o movimento, em ms. */
  reachScale?: number;
  /** Duração máxima de um movimento, em ms. */
  maxReach?: number;
  /** Quanto o caminho se curva (0 = reta). */
  curvature?: number;
  /** Quanto passa do ponto antes de voltar (0 = nada). */
  overshoot?: number;
  easing?: "human" | "smooth" | "snappy" | "linear";
  /** Quanto o ponto de chegada varia dentro do alvo. */
  landingSpread?: number;
  /** Multiplicador de duração dos arrastos. */
  dragPace?: number;
};

export type LabelAnimation = "roll" | "masked-lift" | "fade" | "none";

export type CursorPress = { cursorId: string; target: Element };

export type CursorActions = {
  moveTo: (target: PointerTarget) => Promise<void>;
  hover: (target: PointerTarget) => Promise<void>;
  click: (target: PointerTarget) => Promise<void>;
  drag: (from: PointerTarget, to: PointerTarget) => Promise<void>;
  select: (target: string | Element, start?: number, end?: number) => Promise<void>;
  marquee: (from: PointerTarget, to: PointerTarget, items?: string) => Promise<void>;
  type: (target: string | Element, text: string) => Promise<void>;
  say: (text: string, duration?: number) => Promise<void>;
  wait: (duration: number) => Promise<void>;
  enter: (at?: PointerTarget) => Promise<void>;
  leave: () => Promise<void>;
  clear: () => Promise<void>;
};

export type ShowcasePointerHandle = {
  cursor: (id: string) => CursorActions;
  run: (id: string, steps: CursorStep[]) => Promise<void>;
  restart: () => void;
};

export type ShowcasePointerProps = {
  cursors?: CursorConfig[];
  /** Escala de tempo de movimentos, pausas e digitação. */
  speed?: number;
  /** Aperta a seta e solta um anel na cor do cursor a cada clique simulado. */
  clickEffect?: boolean;
  /** Balanço suave (px) enquanto o cursor descansa. */
  idleDrift?: number;
  /** Quanto o rótulo se atrasa em relação à seta (0 = rígido). */
  labelLag?: number;
  /** Escala da seta e do rótulo. */
  cursorSize?: number;
  /** Repete os roteiros quando todos os cursores terminam. */
  loop?: boolean;
  /** Duração do rastro em ms (0 = sem rastro). */
  trail?: number;
  /** Espessura do rastro, na ponta mais nova. */
  trailWidth?: number;
  motion?: CursorMotion;
  /** Falso congela todos os cursores no lugar. */
  playing?: boolean;
  /** Pausa entre ciclos, em ms. */
  loopDelay?: number;
  showLabels?: boolean;
  labelAnimation?: LabelAnimation;
  /** Chamado depois de cada clique simulado. Nenhum clique nativo é disparado. */
  onCursorPress?: (press: CursorPress) => void;
  /** Chamado antes de cada novo ciclo, com seleções e hover já limpos. */
  onCycle?: () => void;
  height?: number | string;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<ShowcasePointerHandle>;
  children?: ReactNode;
};

/* ------------------------------------------------------------------ */
/* CSS (escopado por prefixo lsp-)                                     */
/* ------------------------------------------------------------------ */

const CSS = `
:where(.lsp-root){position:relative;isolation:isolate}
.lsp-overlay{position:absolute;inset:0;overflow:hidden;pointer-events:none;user-select:none;z-index:20}
.lsp-cursor{position:absolute;left:0;top:0;will-change:transform}
.lsp-body{transform-origin:0 0;opacity:0;transform:scale(calc(var(--s,1)*.6));transition:opacity .22s ease-out,transform .26s ease-out}
.lsp-cursor[data-visible] .lsp-body{opacity:1;transform:scale(var(--s,1));transition:none}
.lsp-arrow{position:absolute;left:-5px;top:-4px;display:block;overflow:visible;transform-origin:5px 4px;filter:drop-shadow(0 1px 1.5px rgb(0 0 0/.22)) drop-shadow(0 3px 6px rgb(0 0 0/.14));transition:transform .14s cubic-bezier(.2,.8,.2,1)}
.lsp-cursor[data-pressed] .lsp-arrow{transform:scale(.86)}
.lsp-edge{fill:#fff;stroke:#fff;stroke-width:5;stroke-linejoin:round}
.lsp-fill{fill:var(--c);stroke:var(--c);stroke-width:1.4;stroke-linejoin:round}
.lsp-anchor{position:absolute;left:19px;top:27px;will-change:transform}
.lsp-root[data-labels="off"] .lsp-anchor{display:none}
.lsp-label{position:relative;display:inline-flex;box-sizing:border-box;overflow:hidden;transform-origin:0 0;padding:.32em .66em .36em;border-radius:.6em;background:var(--c);color:var(--t,#fff);letter-spacing:-.005em;white-space:nowrap;font:600 14px/1.25 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 1px 2px #00000024,0 4px 12px -2px color-mix(in srgb,var(--c) 45%,transparent)}
.lsp-text{display:inline-block;perspective:12em}
.lsp-text[data-layer="out"]{position:absolute;top:.32em;left:.66em}
.lsp-char{display:inline-block;white-space:pre;transform-origin:50% 50% -.55em;backface-visibility:hidden}
.lsp-ripple{position:absolute;left:0;top:0;width:46px;height:46px;border-radius:50%;border:2px solid var(--c);background:color-mix(in srgb,var(--c) 18%,transparent);opacity:0;pointer-events:none;transform:translate(-23px,-23px) scale(.2)}
.lsp-trail{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none;stroke-linecap:round}
.lsp-sel{position:absolute;inset:0}
.lsp-hl{position:absolute;border-radius:2px;background:color-mix(in srgb,var(--c) 26%,transparent);box-shadow:inset 0 -1.5px 0 color-mix(in srgb,var(--c) 70%,transparent)}
.lsp-marquee{position:absolute;border-radius:2px;border:1px solid var(--c);background:color-mix(in srgb,var(--c) 10%,transparent)}
`;

/* ------------------------------------------------------------------ */
/* Motor                                                               */
/* ------------------------------------------------------------------ */

type Vec = { x: number; y: number };
type Ease = (t: number) => number;

type Opts = Required<Omit<ShowcasePointerProps, "cursors" | "motion" | "onCursorPress" | "onCycle" | "height" | "className" | "style" | "ref" | "children">> & {
  cursors: CursorConfig[];
  motion: Required<CursorMotion>;
  onCursorPress?: (press: CursorPress) => void;
  onCycle?: () => void;
};

const DEFAULT_MOTION: Required<CursorMotion> = {
  reachTime: 240,
  reachScale: 150,
  maxReach: 1500,
  curvature: 1,
  overshoot: 1,
  easing: "human",
  landingSpread: 1,
  dragPace: 1.45,
};

const EASES: Record<string, Ease> = {
  human: (t) => t * t * t * (10 - 15 * t + 6 * t * t),
  smooth: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  snappy: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  linear: (t) => t,
};
const outCubic: Ease = (t) => 1 - Math.pow(1 - t, 3);
const SPRING = "cubic-bezier(.34,1.56,.64,1)";
const POWER4_OUT = "cubic-bezier(.165,.84,.44,1)";
const SVG_NS = "http://www.w3.org/2000/svg";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Cursor = {
  cfg: CursorConfig;
  el: HTMLElement;
  body: HTMLElement;
  label: HTMLElement;
  layer: HTMLElement;
  sel: HTMLElement;
  trail: SVGSVGElement;
  segs: SVGLineElement[];
  samples: { x: number; y: number; t: number }[];
  pos: Vec;
  lp: Vec;
  lv: Vec;
  k: number;
  phase: number[];
  busy: number;
  visible: boolean;
  text: string;
  pad: number;
  scale: number;
  move: null | { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number; t0: number; dur: number; ease: Ease; res: () => void; onP?: (s: number) => void };
  widthAnim: Animation | null;
  hovered: Set<Element>;
  pressed: Set<Element>;
  marks: Set<Element>;
  hl: HTMLElement[];
};

type Engine = {
  cursor: (id: string) => CursorActions;
  run: (id: string, steps: CursorStep[]) => Promise<void>;
  restart: () => void;
  destroy: () => void;
};

function toPx(v: number | string, size: number) {
  if (typeof v === "string") return v.trim().endsWith("%") ? (parseFloat(v) / 100) * size : parseFloat(v);
  return v;
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function textRange(el: Element, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let pos = 0;
  let sNode: Text | null = null;
  let eNode: Text | null = null;
  let sOff = 0;
  let eOff = 0;
  let n = walker.nextNode() as Text | null;
  while (n) {
    const len = n.data.length;
    if (!sNode && start <= pos + len) {
      sNode = n;
      sOff = start - pos;
    }
    if (!eNode && end <= pos + len) {
      eNode = n;
      eOff = end - pos;
      break;
    }
    pos += len;
    n = walker.nextNode() as Text | null;
  }
  if (!sNode || !eNode) return null;
  const r = document.createRange();
  r.setStart(sNode, clamp(sOff, 0, sNode.data.length));
  r.setEnd(eNode, clamp(eOff, 0, eNode.data.length));
  return r;
}

function createEngine(root: HTMLElement, overlay: HTMLElement, O: { current: Opts }): Engine {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = mq.matches;
  const onMq = () => (reduce = mq.matches);
  mq.addEventListener("change", onMq);

  let T = 0;
  let lastW = 0;
  let last = 0;
  let raf = 0;
  let gen = 0;
  let inView = true;
  let timers: { at: number; res: () => void }[] = [];
  const cursors: Cursor[] = [];
  const motion = () => O.current.motion;

  const sleep = (ms: number) =>
    ms <= 0 ? Promise.resolve() : new Promise<void>((res) => timers.push({ at: T + ms, res }));

  /* ---------- DOM de cada cursor ---------- */
  const makeLayer = (text: string, kind: "in" | "out"): HTMLElement => {
    const s = document.createElement("span");
    s.className = "lsp-text";
    s.dataset.layer = kind;
    if (O.current.labelAnimation === "roll") {
      for (const ch of text) {
        const c = document.createElement("span");
        c.className = "lsp-char";
        c.textContent = ch;
        s.append(c);
      }
    } else s.textContent = text;
    return s;
  };

  const build = (cfg: CursorConfig, i: number): Cursor => {
    const el = document.createElement("div");
    el.className = "lsp-cursor";
    el.style.setProperty("--c", cfg.color);
    el.style.setProperty("--t", cfg.textColor ?? "#fff");
    const body = document.createElement("div");
    body.className = "lsp-body";
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "lsp-arrow");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "28");
    svg.setAttribute("height", "28");
    for (const cls of ["lsp-edge", "lsp-fill"]) {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("class", cls);
      p.setAttribute("d", "M4.2 3.3 20.1 9.6 13.3 12.3 10.6 19.2Z");
      svg.append(p);
    }
    const anchor = document.createElement("div");
    anchor.className = "lsp-anchor";
    const label = document.createElement("span");
    label.className = "lsp-label";
    const layer = makeLayer(cfg.name, "in");
    label.append(layer);
    anchor.append(label);
    body.append(svg, anchor);
    el.append(body);

    const sel = document.createElement("div");
    sel.className = "lsp-sel";
    sel.style.setProperty("--c", cfg.color);
    const trail = document.createElementNS(SVG_NS, "svg");
    trail.setAttribute("class", "lsp-trail");
    trail.style.stroke = cfg.color;
    const segs: SVGLineElement[] = [];
    for (let n = 0; n < 40; n++) {
      const l = document.createElementNS(SVG_NS, "line");
      l.style.display = "none";
      trail.append(l);
      segs.push(l);
    }
    return {
      cfg,
      el,
      body,
      label,
      layer,
      sel,
      trail,
      segs,
      samples: [],
      pos: { x: 0, y: 0 },
      lp: { x: 0, y: 0 },
      lv: { x: 0, y: 0 },
      k: 1,
      phase: [i * 1.7 + 0.3, i * 2.3 + 1.1, i * 0.9 + 2.2, i * 1.3 + 0.7],
      busy: 0,
      visible: false,
      text: cfg.name,
      pad: 0,
      scale: -1,
      move: null,
      widthAnim: null,
      hovered: new Set(),
      pressed: new Set(),
      marks: new Set(),
      hl: [],
    };
  };

  // left/top em tela; width/height em layout; k = escala de um ancestral com transform (o rect encolhe).
  // As posições dos cursores são em px de layout, então tudo que vem de rects de tela é dividido por k.
  const rect = () => {
    const b = root.getBoundingClientRect();
    const k = root.offsetWidth ? b.width / root.offsetWidth : 1;
    return { left: b.left, top: b.top, width: b.width / k, height: b.height / k, k };
  };

  const defaultStart = (i: number): PointerPoint => ({ x: `${[16, 50, 88][i % 3]}%`, y: `${[72, 45, 80][i % 3]}%` });

  const setPos = (c: Cursor, v: Vec) => {
    c.pos = { ...v };
    c.lp = { ...v };
    c.lv = { x: 0, y: 0 };
    c.samples = [];
    c.el.style.transform = `translate3d(${v.x}px,${v.y}px,0)`;
  };

  /* ---------- alvos ---------- */
  const asEl = (v: string | Element): Element | null =>
    typeof v === "string" ? (root.querySelector(v) ?? document.querySelector(v)) : v;

  const resolve = (t: PointerTarget, spread: boolean): { pt: Vec; el: Element | null } | null => {
    const r = rect();
    if (typeof t === "string" || t instanceof Element) {
      const el = asEl(t);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      const s = motion().landingSpread;
      let fx = 0.5;
      let fy = 0.5;
      if (spread) {
        fx += (Math.random() * 2 - 1) * 0.2 * s;
        fy += 0.1 + (Math.random() * 2 - 1) * 0.15 * s;
      }
      fx = clamp(fx, 0.12, 0.88);
      fy = clamp(fy, 0.15, 0.85);
      return { pt: { x: (b.left - r.left + b.width * fx) / r.k, y: (b.top - r.top + b.height * fy) / r.k }, el };
    }
    if ("target" in t) {
      const el = asEl(t.target);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { pt: { x: (b.left - r.left + b.width * (t.x ?? 0.5)) / r.k, y: (b.top - r.top + b.height * (t.y ?? 0.5)) / r.k }, el };
    }
    return { pt: { x: toPx(t.x, r.width), y: toPx(t.y, r.height) }, el: null };
  };

  const hitAt = (v: Vec, fallback: Element | null): Element | null => {
    const r = rect();
    const e = document.elementFromPoint(r.left + v.x * r.k, r.top + v.y * r.k);
    if (e && root.contains(e) && !overlay.contains(e) && e !== root) return e;
    return fallback;
  };

  /* ---------- estados nos elementos (imitam :hover, :active, :focus) ---------- */
  const mark = (set: Set<Element>, attr: string, el: Element | null) => {
    const next = new Set<Element>();
    for (let n: Element | null = el; n && n !== root; n = n.parentElement) next.add(n);
    for (const e of set) if (!next.has(e)) e.removeAttribute(attr);
    for (const e of next) e.setAttribute(attr, "");
    set.clear();
    for (const e of next) set.add(e);
  };
  const clearMarks = (c: Cursor) => {
    mark(c.hovered, "data-cursor-hover", null);
    mark(c.pressed, "data-cursor-press", null);
    for (const e of c.marks) {
      e.removeAttribute("data-cursor-focus");
      e.removeAttribute("data-cursor-selected");
      e.removeAttribute("data-cursor-drag");
    }
    c.marks.clear();
    c.el.removeAttribute("data-pressed");
  };
  const clearSelection = (c: Cursor) => {
    c.sel.replaceChildren();
    c.hl = [];
  };

  /* ---------- movimento ---------- */
  const glide = (
    c: Cursor,
    to: Vec,
    o: { drag?: boolean; curve?: boolean; overshoot?: boolean; dur?: number; onP?: (s: number) => void } = {},
  ): Promise<void> => {
    const from = { ...c.pos };
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.5 || reduce) {
      c.pos = { ...to };
      o.onP?.(1);
      return Promise.resolve();
    }
    if (d > 60 && !o.drag) mark(c.hovered, "data-cursor-hover", null);
    const m = motion();
    let dur = o.dur ?? Math.min(m.maxReach, m.reachTime + m.reachScale * Math.log(1 + d / 45));
    if (o.drag) dur *= m.dragPace;
    const os = o.overshoot !== false && !o.drag && d > 150 ? m.overshoot * Math.min(7, d * 0.02) : 0;
    const aim = { x: to.x + (dx / d) * os, y: to.y + (dy / d) * os };
    const bulge = o.curve === false ? 0 : m.curvature * 0.15 * d * (0.6 + Math.random() * 0.8) * (Math.random() < 0.5 ? -1 : 1);
    const mx = (from.x + aim.x) / 2 + (-dy / d) * bulge;
    const my = (from.y + aim.y) / 2 + (dx / d) * bulge;
    const ease = EASES[m.easing] ?? EASES.human;
    const run = (p: Omit<NonNullable<Cursor["move"]>, "t0" | "res">) =>
      new Promise<void>((res) => {
        c.move = { ...p, t0: T, res };
      });
    c.samples = c.samples.slice(-60);
    const first = run({ x0: from.x, y0: from.y, cx: mx, cy: my, x1: aim.x, y1: aim.y, dur, ease, onP: o.onP });
    if (os <= 0.5) return first;
    return first.then(() =>
      run({ x0: aim.x, y0: aim.y, cx: (aim.x + to.x) / 2, cy: (aim.y + to.y) / 2, x1: to.x, y1: to.y, dur: 190, ease: outCubic }),
    );
  };

  /* ---------- rótulo ---------- */
  const pad = (c: Cursor) => {
    if (!c.pad) {
      const cs = getComputedStyle(c.label);
      c.pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) || 18.5;
    }
    return c.pad;
  };

  const setLabel = (c: Cursor, text: string, kind: "say" | "revert" | "init") => {
    if (c.text === text && kind !== "init") return;
    c.text = text;
    const o = O.current;
    const old = c.layer;
    const next = makeLayer(text, "in");
    c.widthAnim?.cancel();
    c.widthAnim = null;
    if (kind === "init" || reduce || !c.visible) {
      c.label.replaceChildren(next);
      c.layer = next;
      return;
    }
    const prevW = c.label.offsetWidth;
    old.dataset.layer = "out";
    old.setAttribute("aria-hidden", "true");
    c.label.append(next);
    c.layer = next;
    const toW = next.offsetWidth + pad(c);
    const fromW = kind === "say" ? pad(c) : prevW;
    c.widthAnim = c.label.animate([{ width: `${fromW}px` }, { width: `${toW}px` }], { duration: 460, easing: POWER4_OUT });
    const mode = o.labelAnimation;
    if (mode === "none") {
      old.remove();
      return;
    }
    const finish = (a: Animation | undefined) => {
      if (a) a.onfinish = () => old.remove();
      else old.remove();
    };
    if (mode === "fade") {
      next.animate(
        [
          { opacity: 0, filter: "blur(4px)", transform: "scale(.85)" },
          { opacity: 1, filter: "blur(0)", transform: "scale(1)" },
        ],
        { duration: 450, easing: "cubic-bezier(.215,.61,.355,1)", fill: "backwards" },
      );
      finish(
        old.animate(
          [
            { opacity: 1, filter: "blur(0)", transform: "scale(1)" },
            { opacity: 0, filter: "blur(4px)", transform: "scale(1.08)" },
          ],
          { duration: 220, easing: "ease-out", fill: "forwards" },
        ),
      );
    } else if (mode === "masked-lift") {
      next.animate([{ transform: "translateY(115%)" }, { transform: "translateY(0)" }], { duration: 520, easing: POWER4_OUT, fill: "backwards" });
      finish(old.animate([{ transform: "translateY(0)" }, { transform: "translateY(-115%)" }], { duration: 520, easing: POWER4_OUT, fill: "forwards" }));
    } else {
      const chars = (l: HTMLElement) => Array.from(l.children) as HTMLElement[];
      chars(next).forEach((ch, i) =>
        ch.animate(
          [
            { transform: "rotateX(95deg)", opacity: 0 },
            { transform: "rotateX(0)", opacity: 1 },
          ],
          { duration: 560, delay: i * 22, easing: POWER4_OUT, fill: "backwards" },
        ),
      );
      const out = chars(old).map((ch, i) =>
        ch.animate(
          [
            { transform: "rotateX(0)", opacity: 1 },
            { transform: "rotateX(-95deg)", opacity: 0 },
          ],
          { duration: 560, delay: i * 22, easing: POWER4_OUT, fill: "forwards" },
        ),
      );
      finish(out[out.length - 1]);
    }
  };

  /* ---------- visibilidade ---------- */
  const show = (c: Cursor) => {
    if (c.visible) return;
    c.visible = true;
    c.el.setAttribute("data-visible", "");
    if (reduce) return;
    const s = O.current.cursorSize;
    c.body.animate([{ opacity: 0, transform: `scale(${s * 0.4})` }, { opacity: 1, transform: `scale(${s})` }], { duration: 460, easing: SPRING });
    c.label.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1)" }], { duration: 520, easing: SPRING, fill: "both" });
  };
  const hide = (c: Cursor) => {
    c.visible = false;
    c.el.removeAttribute("data-visible");
  };

  /* ---------- clique ---------- */
  const ripple = (c: Cursor) => {
    if (!O.current.clickEffect || reduce) return;
    const r = document.createElement("span");
    r.className = "lsp-ripple";
    c.el.append(r);
    const a = r.animate(
      [
        { transform: "translate(-23px,-23px) scale(.2)", opacity: 0.55 },
        { transform: "translate(-23px,-23px) scale(1)", opacity: 0 },
      ],
      { duration: 650, easing: "cubic-bezier(.16,1,.3,1)" },
    );
    a.onfinish = () => r.remove();
  };

  const press = async (c: Cursor, el: Element | null) => {
    c.busy++;
    if (O.current.clickEffect) c.el.setAttribute("data-pressed", "");
    mark(c.pressed, "data-cursor-press", el);
    ripple(c);
    await sleep(150);
    c.el.removeAttribute("data-pressed");
    mark(c.pressed, "data-cursor-press", null);
    if (el) O.current.onCursorPress?.({ cursorId: c.cfg.id, target: el });
    c.busy--;
  };

  /* ---------- seleção de texto ---------- */
  const drawHighlight = (c: Cursor, el: Element, s: number, e: number) => {
    const r = rect();
    const range = e > s ? textRange(el, s, e) : null;
    const rects = range ? Array.from(range.getClientRects()) : [];
    while (c.hl.length < rects.length) {
      const h = document.createElement("div");
      h.className = "lsp-hl";
      c.sel.append(h);
      c.hl.push(h);
    }
    c.hl.forEach((h, i) => {
      const q = rects[i];
      if (!q) {
        h.style.display = "none";
        return;
      }
      h.style.display = "";
      h.style.left = `${(q.left - r.left) / r.k}px`;
      h.style.top = `${(q.top - r.top) / r.k}px`;
      h.style.width = `${q.width / r.k}px`;
      h.style.height = `${q.height / r.k}px`;
    });
  };

  const caret = (el: Element, idx: number, side: "left" | "right"): Vec | null => {
    const len = (el.textContent ?? "").length;
    const i = clamp(idx, 0, len);
    const range = side === "left" ? textRange(el, i, Math.min(i + 1, len)) : textRange(el, Math.max(i - 1, 0), i);
    if (!range) return null;
    const q = range.getClientRects()[0] ?? range.getBoundingClientRect();
    const r = rect();
    return { x: ((side === "left" ? q.left : q.right) - r.left) / r.k, y: (q.top - r.top + q.height / 2) / r.k };
  };

  /* ---------- passos ---------- */
  const byId = (id: string) => cursors.find((c) => c.cfg.id === id);

  const runStep = async (c: Cursor, step: CursorStep): Promise<void> => {
    const g = gen;
    const alive = () => g === gen;
    switch (step.action) {
      case "enter": {
        if (step.at) {
          const r = resolve(step.at, false);
          if (r) setPos(c, r.pt);
        }
        show(c);
        return;
      }
      case "leave":
        clearMarks(c);
        hide(c);
        return;
      case "wait":
        await sleep(step.duration);
        return;
      case "call":
        step.fn();
        return;
      case "clear":
        clearMarks(c);
        clearSelection(c);
        return;
      case "move": {
        const r = resolve(step.target, true);
        if (r) await glide(c, r.pt);
        return;
      }
      case "hover": {
        const r = resolve(step.target, true);
        if (!r) return;
        await glide(c, r.pt);
        if (alive()) mark(c.hovered, "data-cursor-hover", hitAt(c.pos, r.el));
        return;
      }
      case "click": {
        const r = resolve(step.target, true);
        if (!r) return;
        await glide(c, r.pt);
        if (!alive()) return;
        const el = hitAt(c.pos, r.el);
        mark(c.hovered, "data-cursor-hover", el);
        await sleep(reduce ? 80 : 275);
        if (!alive()) return;
        await press(c, el);
        return;
      }
      case "say": {
        const mv = step.at ? resolve(step.at, false) : null;
        const moving = mv ? glide(c, mv.pt) : Promise.resolve();
        setLabel(c, step.text, "say");
        await sleep(step.duration ?? 1600);
        if (!alive()) return;
        setLabel(c, c.cfg.name, "revert");
        await sleep(380);
        await moving;
        return;
      }
      case "type": {
        const el = asEl(step.target) as HTMLInputElement | HTMLTextAreaElement | HTMLElement | null;
        if (!el) return;
        const b = el.getBoundingClientRect();
        const r = rect();
        const inside =
          c.pos.x >= (b.left - r.left) / r.k && c.pos.x <= (b.right - r.left) / r.k && c.pos.y >= (b.top - r.top) / r.k && c.pos.y <= (b.bottom - r.top) / r.k;
        if (!inside) {
          const t = resolve(el, true);
          if (t) await glide(c, t.pt);
        }
        if (!alive()) return;
        mark(c.hovered, "data-cursor-hover", hitAt(c.pos, el));
        await sleep(reduce ? 40 : 70);
        await press(c, el);
        if (!alive()) return;
        el.setAttribute("data-cursor-focus", "");
        c.marks.add(el);
        c.busy++;
        const editable = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
        const chars = Array.from(step.text);
        const every = step.interval ?? 110;
        const begin = T;
        for (let i = 0; i < chars.length; i++) {
          if (!alive()) return;
          if (editable) setNativeValue(el, el.value + chars[i]);
          else el.textContent = (el.textContent ?? "") + chars[i];
          // prazos absolutos: o atraso de quadro não se acumula a cada tecla
          if (i < chars.length - 1) await sleep(begin + (i + 1) * every - T);
        }
        await sleep(100);
        el.removeAttribute("data-cursor-focus");
        c.marks.delete(el);
        c.busy--;
        return;
      }
      case "select": {
        const el = asEl(step.target);
        if (!el) return;
        const len = (el.textContent ?? "").length;
        const s = clamp(step.start ?? 0, 0, len);
        const e = clamp(step.end ?? len, 0, len);
        const p0 = caret(el, s, "left");
        const p1 = caret(el, e, "right");
        if (!p0 || !p1) return;
        await glide(c, p0);
        if (!alive()) return;
        await sleep(120);
        c.busy++;
        await glide(c, p1, {
          drag: true,
          curve: false,
          onP: (sp) => drawHighlight(c, el, s, Math.round(s + (e - s) * sp)),
        });
        drawHighlight(c, el, s, e);
        c.busy--;
        return;
      }
      case "marquee": {
        const a = resolve(step.from, false);
        const b = resolve(step.to, false);
        if (!a || !b) return;
        await glide(c, a.pt);
        if (!alive()) return;
        await sleep(100);
        const box = document.createElement("div");
        box.className = "lsp-marquee";
        c.sel.append(box);
        c.busy++;
        const upd = () => {
          const x = Math.min(a.pt.x, c.pos.x);
          const y = Math.min(a.pt.y, c.pos.y);
          const w = Math.abs(c.pos.x - a.pt.x);
          const h = Math.abs(c.pos.y - a.pt.y);
          box.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
          if (step.items) {
            const r = rect();
            root.querySelectorAll(step.items).forEach((it) => {
              const q = it.getBoundingClientRect();
              const hit = q.left < r.left + (x + w) * r.k && q.right > r.left + x * r.k && q.top < r.top + (y + h) * r.k && q.bottom > r.top + y * r.k;
              if (hit) {
                it.setAttribute("data-cursor-selected", "");
                c.marks.add(it);
              }
            });
          }
        };
        await glide(c, b.pt, { drag: true, curve: false, onP: upd });
        upd();
        c.busy--;
        return;
      }
      case "drag": {
        const a = resolve(step.from, true);
        const b = resolve(step.to, true);
        if (!a || !b) return;
        await glide(c, a.pt);
        if (!alive()) return;
        const el = hitAt(c.pos, a.el);
        mark(c.hovered, "data-cursor-hover", el);
        await sleep(160);
        c.busy++;
        c.el.setAttribute("data-pressed", "");
        mark(c.pressed, "data-cursor-press", el);
        el?.setAttribute("data-cursor-drag", "");
        if (el) c.marks.add(el);
        await sleep(90);
        await glide(c, b.pt, { drag: true });
        await sleep(90);
        el?.removeAttribute("data-cursor-drag");
        c.el.removeAttribute("data-pressed");
        mark(c.pressed, "data-cursor-press", null);
        c.busy--;
        return;
      }
    }
  };

  const runScript = async (c: Cursor, steps: CursorStep[], g: number) => {
    for (const s of steps) {
      if (g !== gen) return;
      await runStep(c, s);
    }
  };

  /* ---------- ciclo ---------- */
  const clearAll = () => {
    for (const c of cursors) {
      clearMarks(c);
      clearSelection(c);
    }
    root.querySelectorAll("[data-cursor-hover],[data-cursor-press],[data-cursor-focus],[data-cursor-selected],[data-cursor-drag]").forEach((e) => {
      e.removeAttribute("data-cursor-hover");
      e.removeAttribute("data-cursor-press");
      e.removeAttribute("data-cursor-focus");
      e.removeAttribute("data-cursor-selected");
      e.removeAttribute("data-cursor-drag");
    });
  };

  const cycle = async (g: number) => {
    cursors.forEach((c, i) => {
      c.move = null;
      c.busy = 0;
      c.widthAnim?.cancel();
      setLabel(c, c.cfg.name, "init");
      const r = resolve(c.cfg.start ?? defaultStart(i), false);
      if (r) setPos(c, r.pt);
    });
    cursors.forEach((c) => {
      if (c.cfg.script?.[0]?.action !== "enter") show(c);
    });
    await Promise.all(cursors.map((c) => runScript(c, c.cfg.script ?? [], g)));
    if (g !== gen || !O.current.loop) return;
    await sleep(O.current.loopDelay);
    if (g !== gen) return;
    cursors.forEach(hide);
    clearAll();
    O.current.onCycle?.();
    await sleep(330);
    if (g !== gen) return;
    void cycle(g);
  };

  /* ---------- quadro a quadro ---------- */
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dtReal = last ? clamp(now - last, 0, 64) : 0;
    last = now;
    const o = O.current;
    if (!o.playing || !inView) return;
    const dt = dtReal * o.speed;
    T += dt;
    if (timers.length) {
      const due = timers.filter((t) => t.at <= T);
      if (due.length) {
        timers = timers.filter((t) => t.at > T);
        for (const t of due) t.res();
      }
    }
    for (const c of cursors) stepCursor(c, dt, o);
  };

  const stepCursor = (c: Cursor, dt: number, o: Opts) => {
    const m = c.move;
    if (m) {
      const tau = clamp((T - m.t0) / m.dur, 0, 1);
      const s = m.ease(tau);
      const u = 1 - s;
      c.pos.x = u * u * m.x0 + 2 * u * s * m.cx + s * s * m.x1;
      c.pos.y = u * u * m.y0 + 2 * u * s * m.cy + s * s * m.y1;
      m.onP?.(s);
      if (tau >= 1) {
        c.move = null;
        m.res();
      }
    }
    if (c.scale !== o.cursorSize) {
      c.scale = o.cursorSize;
      c.el.style.setProperty("--s", String(o.cursorSize));
    }
    const resting = !c.move && c.busy === 0;
    c.k += ((resting ? 1 : 0) - c.k) * (1 - Math.exp(-dt / (resting ? 420 : 110)));
    let x = c.pos.x;
    let y = c.pos.y;
    if (o.idleDrift > 0 && !reduce && c.k > 0.001) {
      const a = o.idleDrift * c.k;
      x += a * (Math.sin(T / 1700 + c.phase[0]) * 0.55 + Math.sin(T / 2900 + c.phase[1]) * 0.45);
      y += a * (Math.sin(T / 2100 + c.phase[2]) * 0.55 + Math.sin(T / 3300 + c.phase[3]) * 0.45);
    }
    c.el.style.transform = `translate3d(${x}px,${y}px,0)`;
    // rótulo: mola criticamente amortecida atrás da seta
    const anchor = c.label.parentElement as HTMLElement;
    if (o.labelLag > 0 && !reduce) {
      const w = 35 / Math.max(o.labelLag, 0.02);
      const h = dt / 1000;
      const e = Math.exp(-w * h);
      let ex = c.lp.x - x;
      let ey = c.lp.y - y;
      const bx = c.lv.x + w * ex;
      const by = c.lv.y + w * ey;
      ex = (ex + bx * h) * e;
      ey = (ey + by * h) * e;
      c.lv.x = (c.lv.x - w * bx * h) * e;
      c.lv.y = (c.lv.y - w * by * h) * e;
      ex = clamp(ex, -60, 60);
      ey = clamp(ey, -60, 60);
      c.lp.x = x + ex;
      c.lp.y = y + ey;
      anchor.style.transform = `translate3d(${ex + edge(c, x + ex, o)}px,${ey}px,0)`;
    } else {
      c.lp.x = x;
      c.lp.y = y;
      const sh = edge(c, x, o);
      anchor.style.transform = sh ? `translate3d(${sh}px,0,0)` : "";
    }
    // rastro
    if (o.trail > 0 && !reduce) {
      c.samples.push({ x, y, t: T });
      while (c.samples.length && c.samples[0].t < T - o.trail) c.samples.shift();
      drawTrail(c, o);
    } else if (c.samples.length) {
      c.samples = [];
      drawTrail(c, o);
    }
  };

  /** Empurra o rótulo para dentro do palco quando ele passaria da borda direita. */
  const edge = (c: Cursor, lx: number, o: Opts) => {
    if (!c.visible || lastW <= 0) return 0;
    const right = lx + (19 + c.label.offsetWidth) * o.cursorSize;
    return Math.min(0, lastW - 6 - right);
  };

  const drawTrail = (c: Cursor, o: Opts) => {
    const pts = c.samples;
    const stride = Math.max(1, Math.ceil(pts.length / c.segs.length));
    const sel: { x: number; y: number }[] = [];
    for (let i = 0; i < pts.length; i += stride) sel.push(pts[i]);
    if (pts.length && sel[sel.length - 1] !== pts[pts.length - 1]) sel.push(pts[pts.length - 1]);
    const n = sel.length - 1;
    c.segs.forEach((l, i) => {
      if (i >= n || n < 1) {
        l.style.display = "none";
        return;
      }
      const f = (i + 1) / n;
      l.style.display = "";
      l.setAttribute("x1", String(sel[i].x));
      l.setAttribute("y1", String(sel[i].y));
      l.setAttribute("x2", String(sel[i + 1].x));
      l.setAttribute("y2", String(sel[i + 1].y));
      l.setAttribute("stroke-width", String(Math.max(0.4, o.trailWidth * f)));
      l.setAttribute("stroke-opacity", String(0.7 * f));
    });
  };

  /* ---------- montagem ---------- */
  O.current.cursors.forEach((cfg, i) => cursors.push(build(cfg, i)));
  for (const c of cursors) overlay.append(c.sel, c.trail);
  for (const c of cursors) overlay.append(c.el);

  lastW = rect().width;
  let lastH = rect().height;
  const ro = new ResizeObserver(() => {
    const r = rect();
    if (!r.width || !r.height) return;
    if (lastW && lastH) {
      for (const c of cursors) {
        c.pos.x *= r.width / lastW;
        c.pos.y *= r.height / lastH;
        c.lp.x *= r.width / lastW;
        c.lp.y *= r.height / lastH;
      }
    }
    lastW = r.width;
    lastH = r.height;
  });
  ro.observe(root);
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) inView = e.isIntersecting;
  });
  io.observe(root);

  for (const c of cursors) setLabel(c, c.cfg.name, "init");
  raf = requestAnimationFrame(tick);
  void cycle(gen);

  const noop = () => Promise.resolve();
  return {
    cursor: (id) => {
      const c = byId(id);
      const run = (s: CursorStep) => (c ? runStep(c, s) : noop());
      return {
        moveTo: (target) => run({ action: "move", target }),
        hover: (target) => run({ action: "hover", target }),
        click: (target) => run({ action: "click", target }),
        drag: (from, to) => run({ action: "drag", from, to }),
        select: (target, start, end) => run({ action: "select", target, start, end }),
        marquee: (from, to, items) => run({ action: "marquee", from, to, items }),
        type: (target, text) => run({ action: "type", target, text }),
        say: (text, duration) => run({ action: "say", text, duration }),
        wait: (duration) => run({ action: "wait", duration }),
        enter: (at) => run({ action: "enter", at }),
        leave: () => run({ action: "leave" }),
        clear: () => run({ action: "clear" }),
      };
    },
    run: (id, steps) => {
      const c = byId(id);
      return c ? runScript(c, steps, gen) : noop();
    },
    restart: () => {
      gen++;
      timers = [];
      clearAll();
      for (const c of cursors) {
        hide(c);
        c.move = null;
      }
      void cycle(gen);
    },
    destroy: () => {
      gen++;
      timers = [];
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener("change", onMq);
      clearAll();
      overlay.replaceChildren();
    },
  };
}

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

function signature(cursors: CursorConfig[] | undefined) {
  return JSON.stringify(cursors ?? [], (_k, v) => (typeof v === "function" ? "[fn]" : typeof Element !== "undefined" && v instanceof Element ? "[el]" : v));
}

export function ShowcasePointer({
  cursors,
  speed = 1,
  clickEffect = true,
  idleDrift = 1.5,
  labelLag = 0.35,
  cursorSize = 1,
  loop = true,
  trail = 0,
  trailWidth = 3,
  motion,
  playing = true,
  loopDelay = 1400,
  showLabels = true,
  labelAnimation = "fade",
  onCursorPress,
  onCycle,
  height,
  className,
  style,
  ref,
  children,
}: ShowcasePointerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const opts = useRef<Opts>({
    cursors: cursors ?? [],
    speed,
    clickEffect,
    idleDrift,
    labelLag,
    cursorSize,
    loop,
    trail,
    trailWidth,
    motion: { ...DEFAULT_MOTION, ...motion },
    playing,
    loopDelay,
    showLabels,
    labelAnimation,
    onCursorPress,
    onCycle,
  });

  useEffect(() => {
    opts.current = {
      cursors: cursors ?? [],
      speed,
      clickEffect,
      idleDrift,
      labelLag,
      cursorSize,
      loop,
      trail,
      trailWidth,
      motion: { ...DEFAULT_MOTION, ...motion },
      playing,
      loopDelay,
      showLabels,
      labelAnimation,
      onCursorPress,
      onCycle,
    };
  });

  useImperativeHandle(
    ref,
    () => ({
      cursor: (id) => {
        const none = () => Promise.resolve();
        return (
          engine.current?.cursor(id) ?? {
            moveTo: none,
            hover: none,
            click: none,
            drag: none,
            select: none,
            marquee: none,
            type: none,
            say: none,
            wait: none,
            enter: none,
            leave: none,
            clear: none,
          }
        );
      },
      run: (id, steps) => engine.current?.run(id, steps) ?? Promise.resolve(),
      restart: () => engine.current?.restart(),
    }),
    [],
  );

  const sig = signature(cursors);
  useEffect(() => {
    const root = rootRef.current;
    const overlay = overlayRef.current;
    if (!root || !overlay) return;
    const e = createEngine(root, overlay, opts);
    engine.current = e;
    return () => {
      e.destroy();
      engine.current = null;
    };
  }, [sig]);

  return (
    <div
      ref={rootRef}
      className={["lsp-root", className].filter(Boolean).join(" ")}
      data-labels={showLabels ? "on" : "off"}
      style={{ height, ...style }}
    >
      <style>{CSS}</style>
      {children}
      <div ref={overlayRef} className="lsp-overlay" aria-hidden="true" />
    </div>
  );
}
