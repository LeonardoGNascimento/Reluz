"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type GradientAsciiShape = "horizon" | "pinch" | "rise" | "eclipse";

export type GradientAsciiProps = {
  /** De 2 a 8 cores (lista ou texto separado por vírgula): da mais distante da fonte de luz até a ponta clara. As do meio viram o brilho. */
  colors?: string[] | string;
  /** Forma da luz: horizon, pinch, rise ou eclipse. */
  shape?: GradientAsciiShape;
  /** Caracteres do mais fraco ao mais brilhante. */
  characters?: string;
  /** Altura de cada célula de caractere, em px. */
  cellSize?: number;
  /** Parcela de células com caractere, de 0 a 1. As áreas mais claras enchem primeiro. */
  density?: number;
  /** Força dos caracteres sobre o degradê. */
  glyphOpacity?: number;
  /** Opacidade do degradê atrás dos caracteres. Em 0 só os caracteres ficam. */
  gradientOpacity?: number;
  /** Brilho suave ao redor dos caracteres, de 0 a 1,5. */
  glow?: number;
  /** Parcela de caracteres desenhados fora de foco, de 0 a 1. */
  depthOfField?: number;
  /** Frequência com que os caracteres trocam de brilho, de 0 a 1. */
  flicker?: number;
  /** Suavidade das bordas da forma, de 0 a 1. */
  softness?: number;
  /** Tamanho da forma, de 0,4 a 2,5. */
  scale?: number;
  /** Quanto a luz oscila ao derivar, de 0 a 2. */
  flow?: number;
  /** Velocidade da deriva. 0 deixa a forma parada. */
  speed?: number;
  /** Intensidade do granulado de filme, de 0 a 0,4. */
  grain?: number;
  /** Escolhe outra deriva e outro padrão de caracteres. */
  variation?: number;
  /** Embaralha os caracteres sob o cursor. */
  mouseInteraction?: boolean;
  /** Tamanho da área embaralhada, relativo à altura do contêiner. */
  scrambleRadius?: number;
  /** Efeito do clique: onda, explosão ou nenhum. */
  clickEffect?: "wave" | "burst" | "none";
  /** A luz nasce da fonte enquanto os caracteres são decodificados. */
  intro?: boolean;
  /** Degradê como lavagem em fundo claro, com caracteres um tom mais escuros. "auto" segue o tema da página. */
  lightMode?: boolean | "auto";
  /** Fonte dos caracteres (use uma monoespaçada). */
  fontFamily?: string;
  /** Limite da densidade de pixels. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

const DEFAULT_COLORS = ["#1e3fd8", "#f6f8ff", "#a5d8ff", "#38bdf8"];
const DEFAULT_FONT = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

type RGB = [number, number, number];

function parseColor(c: string): RGB {
  let s = c.trim().replace("#", "");
  if (s.length === 3) s = s.split("").map((x) => x + x).join("");
  const n = parseInt(s.slice(0, 6), 16);
  if (Number.isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function parsePalette(colors: string[] | string): RGB[] {
  const list = (Array.isArray(colors) ? colors : colors.split(","))
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map(parseColor);
  return list.length >= 2 ? list : DEFAULT_COLORS.map(parseColor);
}

function hash(n: number) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Field = { a: number; u: number; h: number };

/** Faixa de brilho assimétrica: sobe devagar do lado da fonte e cai rápido do lado de fora. */
const bump = (s: number, c: number, sl: number, sr: number) => {
  const b = (s - c) / (s < c ? sl : sr);
  return Math.exp(-b * b);
};

type Cfg = {
  W: number;
  H: number;
  t: number;
  seed: number;
  shape: GradientAsciiShape;
  softness: number;
  scale: number;
  flow: number;
  gradientOpacity: number;
  /** progresso da introdução (posição, opacidade e espessura), 0 a 1 */
  e: number;
  /** progresso da cor clara da introdução, 0 a 1 */
  e2: number;
};

/**
 * Campo de luz da forma no ponto (x, y): a = massa/opacidade, u = posição entre a cor distante (0) e a ponta clara (1),
 * h = brilho (faixa clara) por cima da cor base.
 */
function field(x0: number, y0: number, c: Cfg, out: Field) {
  const { W, H, t, seed, shape } = c;
  const k = H / 501;
  const sc = c.scale;
  const e = c.e;
  const e2s = smooth(0, 1, c.e2);
  const lenK = 0.3 + 0.7 * e;
  // deriva: o campo balança de leve
  const x = x0 + c.flow * 0.012 * W * Math.sin(t * 0.55 + y0 * 0.011 + seed * 3.1);
  const y = y0 + c.flow * 0.02 * H * Math.sin(t * 0.43 + x0 * 0.006 + seed * 1.7);
  const nx = (2 * x) / W - 1;
  const nx2 = nx * nx;
  const soft = Math.pow(Math.max(c.softness, 0.05) / 0.5, 0.8);
  let a = 0;
  let u = 0;
  let h = 0;

  if (shape === "horizon") {
    const yc = H * (0.405 + 0.14 * Math.abs(nx) * nx2) + 0.13 * H * (1 - e);
    const dy = y - yc;
    const below = 0.3 * H * sc * soft * (0.7 + 0.3 * e);
    const reach = 0.2 * H * Math.exp(6 * e2s);
    a =
      dy <= 0
        ? 1 - smooth(0, 1, -dy / reach)
        : 1 - 0.5 * clamp01(dy / below) - 0.5 * smooth(0, 1, dy / below);
    u = clamp01((0.062 * H - dy) / (0.306 * H * sc));
    const sx = (x - W * (0.5 + 0.03 * c.flow * Math.sin(t * 0.3 + seed))) / (0.27 * W * sc);
    const sy = y / (0.3 * H * sc);
    const sx2 = (x - W * 0.89) / (0.04 * W);
    const sy2 = (y - 0.07 * H) / (0.05 * H);
    const sx3 = (x - W * 0.82) / (0.14 * W);
    const sy3 = y / (0.14 * H);
    h =
      Math.min(
        1,
        0.95 * Math.exp(-(sx * sx * sx * sx + sy * sy)) + 0.6 * Math.exp(-(sx2 * sx2 + sy2 * sy2)) + 0.28 * Math.exp(-(sx3 * sx3 + sy3 * sy3)),
      );
  } else if (shape === "eclipse") {
    const R = 0.236 * H * sc * (0.55 + 0.45 * e);
    const d = Math.hypot(x - W / 2, y - H / 2) - R;
    const s = d / (k * sc * lenK);
    if (s < 0) {
      a = 0;
      u = 0;
    } else {
      const edge = 0.6 + 0.4 * smooth(0, 10, s);
      const fade = Math.min(1, 3.35 * Math.exp(-s / (38 * soft)));
      a = Math.min(edge, fade);
      u = 1 - clamp01((s - 6) / 50);
      h = 0.95 * bump(s, 29, 14, 8);
    }
  } else if (shape === "rise") {
    const yE = H * (1 + 0.25 * nx2) + 0.35 * H * (1 - e);
    const s = (yE - y) / (3 * k * sc * lenK);
    const sFade = (0.14 * H * sc * soft) / (3 * k * sc);
    a = s < 58 ? 1 : 1 - smooth(0, 1, (s - 58) / Math.max(sFade, 1));
    u = 1 - clamp01((s - 8) / 50);
    h = 0.9 * bump(s, 33, 18, 10);
  } else {
    // pinch
    const dyk = Math.abs(y - 0.49 * H) / k;
    const tx = Math.min(Math.abs(nx) / 0.9, 1);
    const r = 32 * Math.sqrt(1 - tx * tx * tx) * sc;
    const m = (1 + 0.9 * nx2) * sc * lenK;
    const sy = dyk - r;
    const sxe = (Math.max(0, Math.abs(nx) - 0.9) * W) / (2 * k);
    const s = (sy > 0 || sxe > 0 ? Math.hypot(Math.max(sy, 0), sxe) : sy) / m;
    const fadeLen = (36 + 25 * nx2) * soft;
    a = s < 58 ? 1 : 1 - smooth(0, 1, (s - 58) / fadeLen);
    u = 1 - clamp01((s - 8 * (1 - tx * tx)) / 50);
    h = 0.75 * bump(s, 33, 14, 9);
  }
  const ie = smooth(0, 0.7, e);
  out.a = a * ie * c.gradientOpacity;
  out.u = u * e2s;
  out.h = h * e2s;
}

/** Cor do ponto a partir do campo (sem alfa). */
function shade(f: Field, pal: RGB[], out: RGB) {
  const n = pal.length;
  const c0 = pal[0];
  const c1 = pal[n - 1];
  const u = f.u;
  let r = c0[0] + (c1[0] - c0[0]) * u;
  let g = c0[1] + (c1[1] - c0[1]) * u;
  let b = c0[2] + (c1[2] - c0[2]) * u;
  const h = f.h;
  if (h > 0.002) {
    // brilho: das cores do meio, a última delas no fraco e a primeira no forte
    let hr: number, hg: number, hb: number;
    if (n >= 3) {
      const mids = n - 2;
      const p = h * (mids - 1);
      const i = Math.min(mids - 1, Math.max(0, Math.floor(p)));
      const fr = mids === 1 ? 0 : p - i;
      const A = pal[n - 2 - i];
      const B = pal[Math.max(1, n - 3 - i)];
      hr = A[0] + (B[0] - A[0]) * fr;
      hg = A[1] + (B[1] - A[1]) * fr;
      hb = A[2] + (B[2] - A[2]) * fr;
    } else {
      hr = c1[0] + (255 - c1[0]) * 0.7;
      hg = c1[1] + (255 - c1[1]) * 0.7;
      hb = c1[2] + (255 - c1[2]) * 0.7;
    }
    const w = Math.min(1, h * 1.05);
    r += (hr - r) * w;
    g += (hg - g) * w;
    b += (hb - b) * w;
  }
  out[0] = r;
  out[1] = g;
  out[2] = b;
}

export function GradientAscii({
  colors = DEFAULT_COLORS,
  shape = "horizon",
  characters = " =+xX0S8#@",
  cellSize = 18,
  density = 0.8,
  glyphOpacity = 0.85,
  gradientOpacity = 0.9,
  glow = 0.2,
  depthOfField = 0,
  flicker = 0.2,
  softness = 0.5,
  scale = 1,
  flow = 0.5,
  speed = 1,
  grain = 0.08,
  variation = 0,
  mouseInteraction = true,
  scrambleRadius = 0.1,
  clickEffect = "wave",
  intro = true,
  lightMode = "auto",
  fontFamily = DEFAULT_FONT,
  dpr,
  className,
  style,
  children,
}: GradientAsciiProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const props = useRef({
    colors, shape, characters, cellSize, density, glyphOpacity, gradientOpacity, glow, depthOfField, flicker, softness,
    scale, flow, speed, grain, variation, mouseInteraction, scrambleRadius, clickEffect, intro, lightMode, fontFamily, dpr,
  });
  const redraw = useRef<() => void>(() => {});
  const relayout = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = {
      colors, shape, characters, cellSize, density, glyphOpacity, gradientOpacity, glow, depthOfField, flicker, softness,
      scale, flow, speed, grain, variation, mouseInteraction, scrambleRadius, clickEffect, intro, lightMode, fontFamily, dpr,
    };
    relayout.current();
    redraw.current();
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mk = () => document.createElement("canvas");
    const gc = mk(); // degradê em baixa resolução
    const gctx = gc.getContext("2d");
    const glyphs = mk();
    const gl = glyphs.getContext("2d");
    const blurred = mk();
    const bl = blurred.getContext("2d");
    const noise = mk();
    if (!gctx || !gl || !bl) return;

    // granulado: pixels pretos e brancos aleatórios
    noise.width = noise.height = 192;
    const nctx = noise.getContext("2d");
    if (nctx) {
      const img = nctx.createImageData(192, 192);
      for (let i = 0; i < 192 * 192; i++) {
        const v = Math.random() < 0.5 ? 0 : 255;
        img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = 255;
      }
      nctx.putImageData(img, 0, 0);
    }
    const noisePat = ctx.createPattern(noise, "repeat");

    let W = 0;
    let H = 0;
    let ratio = 1;
    let cw = 10.8;
    let ch = 18;
    let cols = 0;
    let rows = 0;
    let scr = new Float32Array(0); // ms restantes de embaralhamento por célula
    let seedCells = new Float32Array(0);
    let raf = 0;
    let visible = true;
    let tField = 0;
    let clock = 0; // ms desde o início
    let introT = 0;
    let last = 0;
    let lightNow = false;
    let lastVar = 0;
    let fam = DEFAULT_FONT;
    const pointer = { x: -1e4, y: -1e4, on: false };
    const waves: { x: number; y: number; t0: number; kind: "wave" | "burst" }[] = [];
    const f: Field = { a: 0, u: 0, h: 0 };
    const rgb: RGB = [0, 0, 0];

    const readLight = () => {
      const l = props.current.lightMode;
      if (l === "auto") return !document.documentElement.classList.contains("dark");
      return !!l;
    };

    const fieldStep = () => Math.max(2, Math.ceil(Math.sqrt((W * H) / 70000)));

    const layout = () => {
      const p = props.current;
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      W = Math.max(1, wrap.clientWidth);
      H = Math.max(1, wrap.clientHeight);
      ratio = Math.min(window.devicePixelRatio || 1, p.dpr ?? 2);
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      glyphs.width = blurred.width = canvas.width;
      glyphs.height = blurred.height = canvas.height;
      ch = Math.max(6, p.cellSize);
      const cssVar = getComputedStyle(wrap).getPropertyValue("--font-geist-mono").trim();
      fam = p.fontFamily === DEFAULT_FONT && cssVar ? `${cssVar}, ${p.fontFamily}` : p.fontFamily;
      gl.font = `${ch}px ${fam}`;
      const m = gl.measureText("M").width;
      cw = m > 2 ? m : ch * 0.6;
      cols = Math.ceil(W / cw) + 1;
      rows = Math.ceil(H / ch) + 1;
      scr = new Float32Array(cols * rows);
      seedCells = new Float32Array(cols * rows);
      lastVar = p.variation;
      for (let i = 0; i < seedCells.length; i++) seedCells[i] = hash(i * 7 + Math.floor(p.variation * 131) + 11);
      const step = fieldStep();
      gc.width = Math.ceil(W / step) + 1;
      gc.height = Math.ceil(H / step) + 1;
    };

    const draw = (dt: number) => {
      const p = props.current;
      lightNow = readLight();
      const pal = parsePalette(p.colors);
      const animate = !reduced.matches;
      const seed = p.variation * 1.37;
      const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const on = p.intro && animate;
      const e = on ? ease(clamp01((introT - 0.15) / 1.6)) : 1;
      const e2 = on ? ease(clamp01((introT - 1.1) / 2.1)) : 1;
      const cfg: Cfg = {
        W, H, t: tField + p.variation * 17, seed, shape: p.shape, softness: p.softness, scale: Math.max(0.2, p.scale),
        flow: p.flow, gradientOpacity: p.gradientOpacity, e, e2,
      };

      // 1) degradê em baixa resolução
      const step = fieldStep();
      const gw = gc.width;
      const gh = gc.height;
      const img = gctx.createImageData(gw, gh);
      const d = img.data;
      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          field((i + 0.5) * step, (j + 0.5) * step, cfg, f);
          const o = (j * gw + i) * 4;
          if (f.a < 0.003) {
            d[o + 3] = 0;
            continue;
          }
          shade(f, pal, rgb);
          d[o] = rgb[0];
          d[o + 1] = rgb[1];
          d[o + 2] = rgb[2];
          d[o + 3] = Math.round(f.a * 255);
        }
      }
      gctx.putImageData(img, 0, 0);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(gc, 0, 0, gc.width * step, gc.height * step);
      if (p.shape === "eclipse" && e > 0.02) {
        // fio nítido na borda do disco, seguindo a mesma deriva do campo
        const R = 0.236 * H * cfg.scale * (0.55 + 0.45 * e);
        const ax = cfg.flow * 0.012 * W;
        const ay = cfg.flow * 0.02 * H;
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const th = (i / 160) * Math.PI * 2;
          const px = W / 2 + R * Math.cos(th);
          const py = H / 2 + R * Math.sin(th);
          let x0 = px;
          let y0 = py;
          for (let it = 0; it < 3; it++) {
            x0 = px - ax * Math.sin(cfg.t * 0.55 + y0 * 0.011 + seed * 3.1);
            y0 = py - ay * Math.sin(cfg.t * 0.43 + x0 * 0.006 + seed * 1.7);
          }
          if (i === 0) ctx.moveTo(x0, y0);
          else ctx.lineTo(x0, y0);
        }
        ctx.closePath();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(${pal[0][0] | 0},${pal[0][1] | 0},${pal[0][2] | 0},${(0.6 * smooth(0, 0.7, e) * p.gradientOpacity).toFixed(3)})`;
        ctx.stroke();
      }
      if (p.grain > 0 && noisePat) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "source-atop";
        ctx.globalAlpha = Math.min(1, p.grain * 0.45);
        ctx.translate(Math.floor(Math.random() * 192), Math.floor(Math.random() * 192));
        ctx.fillStyle = noisePat;
        ctx.fillRect(-192, -192, canvas.width + 384, canvas.height + 384);
        ctx.restore();
      }

      // 2) caracteres
      const chars = Array.from(p.characters.length ? p.characters : " =+xX0S8#@");
      const n = chars.length;
      const rScr = Math.max(0, p.scrambleRadius) * H;
      // decrementa e propaga ondas
      if (dt > 0) for (let i = 0; i < scr.length; i++) if (scr[i] > 0) scr[i] -= dt;
      for (let w = waves.length - 1; w >= 0; w--) {
        const wv = waves[w];
        const age = clock - wv.t0;
        if (age > (wv.kind === "wave" ? 1800 : 100)) waves.splice(w, 1);
      }
      for (const wv of waves) {
        const age = clock - wv.t0;
        const x0 = Math.max(0, Math.floor((wv.x - H) / cw));
        const x1 = Math.min(cols - 1, Math.ceil((wv.x + H) / cw));
        const y0 = Math.max(0, Math.floor((wv.y - H) / ch));
        const y1 = Math.min(rows - 1, Math.ceil((wv.y + H) / ch));
        const ringR = (age / 1000) * 0.7 * H;
        for (let j = y0; j <= y1; j++) {
          for (let i = x0; i <= x1; i++) {
            const dx = (i + 0.5) * cw - wv.x;
            const dy = (j + 0.5) * ch - wv.y;
            const dd = Math.hypot(dx, dy);
            if (wv.kind === "wave") {
              if (Math.abs(dd - ringR) < 0.06 * H + ch) scr[j * cols + i] = Math.max(scr[j * cols + i], 420);
            } else if (dd < 0.3 * H) {
              scr[j * cols + i] = Math.max(scr[j * cols + i], 260 + 700 * (dd / (0.3 * H)));
            }
          }
        }
      }
      if (p.mouseInteraction && pointer.on && rScr > 0 && animate) {
        const x0 = Math.max(0, Math.floor((pointer.x - rScr) / cw));
        const x1 = Math.min(cols - 1, Math.ceil((pointer.x + rScr) / cw));
        const y0 = Math.max(0, Math.floor((pointer.y - rScr) / ch));
        const y1 = Math.min(rows - 1, Math.ceil((pointer.y + rScr) / ch));
        for (let j = y0; j <= y1; j++) {
          for (let i = x0; i <= x1; i++) {
            const dd = Math.hypot((i + 0.5) * cw - pointer.x, (j + 0.5) * ch - pointer.y);
            if (dd < rScr) scr[j * cols + i] = Math.max(scr[j * cols + i], 380 + 520 * (1 - dd / rScr));
          }
        }
      }

      gl.setTransform(1, 0, 0, 1, 0, 0);
      gl.clearRect(0, 0, glyphs.width, glyphs.height);
      gl.setTransform(ratio, 0, 0, ratio, 0, 0);
      gl.font = `${ch}px ${fam}`;
      gl.textAlign = "center";
      gl.textBaseline = "middle";
      const useDof = p.depthOfField > 0.001;
      if (useDof) {
        bl.setTransform(1, 0, 0, 1, 0, 0);
        bl.clearRect(0, 0, blurred.width, blurred.height);
        bl.setTransform(ratio, 0, 0, ratio, 0, 0);
        bl.font = gl.font;
        bl.textAlign = "center";
        bl.textBaseline = "middle";
      }
      const flickRate = p.flicker * 1.4;
      const ms = clock;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const idx = j * cols + i;
          const px = (i + 0.5) * cw;
          const py = (j + 0.5) * ch;
          field(px, py, cfg, f);
          if (f.a < 0.02) continue;
          const sd = seedCells[idx];
          const show = p.density * (0.7 + 0.3 * (1 - f.u)) * smooth(0.03, 0.5, f.a / Math.max(0.05, p.gradientOpacity));
          const scrambling = scr[idx] > 0;
          const decoding = e2 < 0.9 * hash(idx * 3 + 5) + 0.05;
          if (!scrambling && !decoding && sd > show) continue;
          let ci: number;
          if (scrambling || decoding) {
            if (!scrambling && sd > show * 1.4) continue;
            const ep = Math.floor(ms / 60 + sd * 20);
            ci = 1 + Math.floor(hash(idx * 131 + ep * 17) * (n - 1));
          } else {
            const ep = flickRate > 0 && animate ? Math.floor((ms / 1000) * flickRate + sd * 40) : 0;
            const jit = (hash(idx * 29 + 3) - 0.5) * 0.34 + (flickRate > 0 && animate ? (hash(idx * 97 + ep * 13) - 0.5) * 0.28 * Math.min(1, p.flicker * 3) : 0);
            const level = f.a / Math.max(0.05, p.gradientOpacity) * (0.55 + 0.45 * (1 - f.u)) * (1 - 0.35 * f.h);
            ci = Math.max(0, Math.min(n - 1, Math.floor((level + jit) * n)));
          }
          const chr = chars[ci];
          if (chr === " ") continue;
          shade(f, pal, rgb);
          let r: number, g: number, b: number;
          if (lightNow) {
            r = rgb[0] * 0.86; g = rgb[1] * 0.86; b = rgb[2] * 0.86;
          } else {
            r = rgb[0] + (255 - rgb[0]) * 0.55; g = rgb[1] + (255 - rgb[1]) * 0.55; b = rgb[2] + (255 - rgb[2]) * 0.55;
          }
          const al = p.glyphOpacity * 0.55 * clamp01(0.25 + (f.a / Math.max(0.05, p.gradientOpacity)) * 1.1) * (scrambling ? 1 : 0.9);
          const target = useDof && hash(idx * 41 + 9) < p.depthOfField ? bl : gl;
          target.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${al.toFixed(3)})`;
          target.fillText(chr, px, py + ch * 0.04);
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      if (p.glow > 0.001) {
        ctx.save();
        ctx.filter = `blur(${Math.max(1, ch * 0.28 * ratio).toFixed(1)}px)`;
        ctx.globalAlpha = Math.min(1, p.glow * 1.6);
        ctx.drawImage(glyphs, 0, 0);
        ctx.restore();
      }
      ctx.drawImage(glyphs, 0, 0);
      if (useDof) {
        ctx.save();
        ctx.filter = `blur(${(1.6 * ratio).toFixed(1)}px)`;
        ctx.drawImage(blurred, 0, 0);
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      clock += dt;
      introT += dt / 1000;
      tField += (dt / 1000) * props.current.speed;
      draw(dt);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced.matches || !visible) {
        draw(0);
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    relayout.current = () => {
      if (!W) return;
      const p = props.current;
      const needs = Math.abs(ch - Math.max(6, p.cellSize)) > 0.01 || lastVar !== p.variation;
      if (needs) layout();
    };
    redraw.current = () => {
      if (reduced.matches || !visible) draw(0);
    };

    const local = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      const sx = wrap.offsetWidth ? r.width / wrap.offsetWidth : 1;
      const sy = wrap.offsetHeight ? r.height / wrap.offsetHeight : 1;
      pointer.x = (e.clientX - r.left) / sx;
      pointer.y = (e.clientY - r.top) / sy;
    };
    const onMove = (e: PointerEvent) => {
      local(e);
      pointer.on = true;
    };
    const onLeave = () => {
      pointer.on = false;
    };
    const onDown = (e: PointerEvent) => {
      const kind = props.current.clickEffect;
      if (kind === "none") return;
      local(e);
      waves.push({ x: pointer.x, y: pointer.y, t0: clock, kind });
    };

    const ro = new ResizeObserver(() => {
      layout();
      draw(0);
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    const mo = new MutationObserver(() => redraw.current());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    ro.observe(wrap);
    io.observe(wrap);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    wrap.addEventListener("pointerdown", onDown);
    reduced.addEventListener("change", start);
    layout();
    start();
    let alive = true;
    document.fonts
      ?.load(`${ch}px ${fam}`, "M")
      .then(() => {
        if (!alive) return;
        layout();
        redraw.current();
      })
      .catch(() => {});

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("pointerdown", onDown);
      reduced.removeEventListener("change", start);
      redraw.current = () => {};
      relayout.current = () => {};
    };
  }, []);

  return (
    <div ref={wrapRef} className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
      {children ? <div style={{ position: "relative" }}>{children}</div> : null}
    </div>
  );
}
