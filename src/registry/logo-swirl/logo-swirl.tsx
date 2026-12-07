"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";

export type LogoSwirlMaterial = {
  /** Texto do botão no seletor. */
  label: string;
  /** Brilho mais claro do material (cantos iluminados). */
  light: string;
  /** Tom mais fundo (a faixa de sombra da placa). */
  deep: string;
  /** Tom médio, a cor "de corpo". */
  mid: string;
  /** Tom suave, entre o claro e o médio. */
  soft: string;
  /** Cor da luz no fundo escuro. */
  glow: string;
  /** Cor do fundo na parte de baixo, na cena escura. */
  backdrop: string;
  /** Cor do fundo na parte de baixo, na cena clara. */
  backdropLight: string;
};

export type LogoSwirlPreset = "purple" | "metal" | "ember" | "ocean" | "mint" | "gold";

export type LogoSwirlProps = {
  /** Imagem do logo (SVG, PNG ou data URL). Só o contorno é usado; sem transparência, o logo é separado do fundo pela cor. */
  logo?: string;
  /** Materiais do seletor: nomes prontos ou objetos. */
  materials?: (LogoSwirlPreset | LogoSwirlMaterial)[];
  /** Material ativo (controlado). */
  value?: number;
  /** Material inicial (não controlado). */
  defaultValue?: number;
  onChange?: (index: number) => void;
  /** Troca sozinha a cada N segundos. 0 desliga. Pausa com o ponteiro em cima ou foco. */
  autoplay?: number;
  /** Duração da troca, em segundos. */
  duration?: number;
  /** Fração da placa que o logo ocupa. */
  logoScale?: number;
  /** Lado da placa em px; "auto" acompanha o tamanho do componente. */
  plateSize?: number | "auto";
  /** "dark": fundo escuro com luz branca. "light": fundo claro, a luz vira a cor do material. */
  scene?: "dark" | "light";
  /** Mostra o seletor de vidro embaixo. */
  showToggle?: boolean;
  /** Altura do componente. */
  height?: number | string;
  className?: string;
  style?: CSSProperties;
};

/* ---------- cor ---------- */

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "").trim();
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(r: number, g: number, b: number) {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}
function rgba(hex: string, a: number) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function mixHex(a: string, b: string, t: number) {
  const A = parseHex(a);
  const B = parseHex(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToHex(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

/** Monta um material completo a partir de uma cor só. */
export function logoSwirlMaterialFrom(hex: string, label = "Cor"): LogoSwirlMaterial {
  const [h, s, l] = rgbToHsl(...parseHex(hex));
  const sat = Math.max(0.45, Math.min(0.95, s));
  return {
    label,
    deep: hslToHex(h, sat, Math.max(0.42, Math.min(0.6, l))),
    mid: hslToHex(h + 10, sat * 0.85, Math.max(0.5, Math.min(0.66, l + 0.12))),
    soft: hslToHex(h + 14, sat * 0.9, 0.78),
    light: hslToHex(h + 8, 0.8, 0.96),
    glow: hslToHex(h, 0.9, 0.92),
    backdrop: hslToHex(h, 0.32, 0.36),
    backdropLight: hslToHex(h, 0.7, 0.88),
  };
}

const PRESETS: Record<LogoSwirlPreset, LogoSwirlMaterial> = {
  purple: {
    label: "Roxo", light: "#fcf1fe", deep: "#8a4ff6", mid: "#b672ea", soft: "#d99ffb",
    glow: "#e9dcff", backdrop: "#603f81", backdropLight: "#d9c6f4",
  },
  metal: {
    label: "Metal", light: "#fbfcff", deep: "#5f6581", mid: "#7f809e", soft: "#b4b9cc",
    glow: "#eef1ff", backdrop: "#5c607f", backdropLight: "#cfd3e2",
  },
  ember: logoSwirlMaterialFrom("#ff5a1f", "Brasa"),
  ocean: logoSwirlMaterialFrom("#2f7bff", "Oceano"),
  mint: logoSwirlMaterialFrom("#17b890", "Menta"),
  gold: logoSwirlMaterialFrom("#e0a418", "Ouro"),
};

function resolveMaterial(m: LogoSwirlPreset | LogoSwirlMaterial): LogoSwirlMaterial {
  return typeof m === "string" ? (PRESETS[m] ?? PRESETS.purple) : m;
}

/* ---------- logo padrão: marca fictícia (lua em crescente + ponto) ---------- */

const DEFAULT_LOGO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><mask id="m"><rect width="100" height="100" fill="#fff"/><circle cx="64" cy="38" r="33" fill="#000"/></mask></defs><circle cx="50" cy="50" r="42" fill="#fff" mask="url(#m)"/><circle cx="72" cy="27" r="6.5" fill="#fff"/></svg>',
  );

/* ---------- geometria e easing ---------- */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// Fração da volta já revelada em função do progresso: sai rápido e assenta perto de 40% da duração.
const SWEEP: [number, number][] = [[0, 0], [0.05, 0.15], [0.15, 0.33], [0.25, 0.55], [0.35, 0.75], [0.46, 0.95], [0.56, 1]];
const sweepOf = (p: number) => {
  for (let i = 1; i < SWEEP.length; i++) {
    if (p <= SWEEP[i][0]) {
      const [x0, y0] = SWEEP[i - 1];
      const [x1, y1] = SWEEP[i];
      return y0 + ((y1 - y0) * (p - x0)) / (x1 - x0);
    }
  }
  return 1;
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const START_ANGLE = Math.PI / 4; // canto inferior direito
const RADIUS_K = 0.28;

function roundRectPath(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Distância do centro até a borda da placa (quadrado arredondado ~ superelipse) na direção theta. */
function rimDistance(half: number, theta: number) {
  const n = 5;
  return half / Math.pow(Math.pow(Math.abs(Math.cos(theta)), n) + Math.pow(Math.abs(Math.sin(theta)), n), 1 / n);
}

function radial(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a0: number, a1 = 0) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a0));
  g.addColorStop(1, rgba(color, a1));
  return g;
}

/** Corpo da placa com o material: faixas de luz e sombra como num vidro líquido. */
function paintPlate(c: CanvasRenderingContext2D, m: LogoSwirlMaterial, x: number, y: number, s: number, glass = false) {
  const r = s * RADIUS_K;
  c.save();
  roundRectPath(c, x, y, s, s, r);
  c.clip();
  c.fillStyle = m.mid;
  c.fillRect(x, y, s, s);
  const a = c.createLinearGradient(x, y, x + s, y + s);
  a.addColorStop(0, m.light);
  a.addColorStop(0.26, m.soft);
  a.addColorStop(0.5, m.mid);
  a.addColorStop(0.76, m.soft);
  a.addColorStop(1, m.light);
  c.fillStyle = a;
  c.fillRect(x, y, s, s);
  c.fillStyle = radial(c, x + s * 1.0, y + s * 0.26, s * 0.56, m.deep, 0.95);
  c.fillRect(x, y, s, s);
  c.fillStyle = radial(c, x + s * 0.42, y + s * 0.52, s * 0.46, m.soft, 0.5);
  c.fillRect(x, y, s, s);
  c.fillStyle = radial(c, x + s * 0.1, y + s * 0.08, s * 0.5, m.light, 0.7);
  c.fillRect(x, y, s, s);
  c.fillStyle = radial(c, x + s * 0.92, y + s * 0.96, s * 0.42, m.light, 0.85);
  c.fillRect(x, y, s, s);
  // sombra suave embaixo à esquerda dá volume
  c.fillStyle = radial(c, x + s * 0.1, y + s * 0.95, s * 0.4, m.mid, 0.35);
  c.fillRect(x, y, s, s);
  if (glass) {
    // vidro: as bordas ficam mais transparentes e deixam o fundo aparecer
    c.globalCompositeOperation = "destination-out";
    roundRectPath(c, x + s * 0.03, y + s * 0.03, s * 0.94, s * 0.94, r * 0.9);
    c.lineWidth = s * 0.07;
    c.strokeStyle = "rgba(0,0,0,0.3)";
    c.stroke();
    c.globalCompositeOperation = "source-over";
  }
  c.restore();
  // borda: fio claro, mais forte no alto à esquerda
  c.save();
  roundRectPath(c, x + 0.6, y + 0.6, s - 1.2, s - 1.2, r - 0.6);
  const rim = c.createLinearGradient(x, y, x + s, y + s);
  rim.addColorStop(0, "rgba(255,255,255,0.9)");
  rim.addColorStop(0.5, "rgba(255,255,255,0.25)");
  rim.addColorStop(1, "rgba(255,255,255,0.7)");
  c.strokeStyle = rim;
  c.lineWidth = 1.2;
  c.stroke();
  c.restore();
}

/* ---------- logo: imagem -> máscara branca recortada ---------- */

function buildMask(img: HTMLImageElement): HTMLCanvasElement | null {
  const N = 320;
  const src = document.createElement("canvas");
  src.width = src.height = N;
  const c = src.getContext("2d", { willReadFrequently: true });
  if (!c) return null;
  const k = Math.min(N / (img.naturalWidth || N), N / (img.naturalHeight || N));
  const w = (img.naturalWidth || N) * k;
  const h = (img.naturalHeight || N) * k;
  c.drawImage(img, (N - w) / 2, (N - h) / 2, w, h);
  let data: ImageData;
  try {
    data = c.getImageData(0, 0, N, N);
  } catch {
    return null;
  }
  const px = data.data;
  let transparent = false;
  for (let i = 3; i < px.length; i += 4) {
    if (px[i] < 250) {
      transparent = true;
      break;
    }
  }
  const alpha = new Uint8ClampedArray(N * N);
  if (transparent) {
    for (let i = 0; i < N * N; i++) alpha[i] = px[i * 4 + 3];
  } else {
    const br = px[0], bgc = px[1], bb = px[2];
    for (let i = 0; i < N * N; i++) {
      const d = Math.abs(px[i * 4] - br) + Math.abs(px[i * 4 + 1] - bgc) + Math.abs(px[i * 4 + 2] - bb);
      alpha[i] = Math.max(0, Math.min(255, ((d - 40) / 80) * 255));
    }
  }
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (alpha[y * N + x] > 16) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  const out = document.createElement("canvas");
  out.width = cw;
  out.height = ch;
  const oc = out.getContext("2d");
  if (!oc) return null;
  const od = oc.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      od.data[i] = od.data[i + 1] = od.data[i + 2] = 255;
      od.data[i + 3] = alpha[(y + y0) * N + x + x0];
    }
  }
  oc.putImageData(od, 0, 0);
  return out;
}

/* ---------- motor de desenho ---------- */

type Config = {
  materials: LogoSwirlMaterial[];
  scene: "dark" | "light";
  duration: number;
  logoScale: number;
  plateSize: number | "auto";
};

type Engine = {
  setConfig: (c: Config) => void;
  setLogo: (m: HTMLCanvasElement | null) => void;
  go: (to: number, animate: boolean) => void;
};

function createEngine(canvas: HTMLCanvasElement, wrap: HTMLElement): Engine {
  const ctx = canvas.getContext("2d")!;
  let cfg: Config = { materials: [PRESETS.purple, PRESETS.metal], scene: "dark", duration: 0.62, logoScale: 0.56, plateSize: "auto" };
  let mask: HTMLCanvasElement | null = null;
  let glyph: HTMLCanvasElement | null = null;
  let glyphKey = "";
  let dots: CanvasPattern | null = null;
  let dotsKey = 0;
  let dpr = 1;
  let W = 0;
  let H = 0;
  let from = 0;
  let to = 0;
  let t0 = 0;
  let raf = 0;
  const layerA = document.createElement("canvas");
  const layerB = document.createElement("canvas");
  const plateLayer = document.createElement("canvas");
  const baseLayer = document.createElement("canvas");
  const TAIL = 0.55;

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    // tamanho de layout: o rect encolhe dentro de um ancestral com transform
    W = wrap.clientWidth;
    H = wrap.clientHeight;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
  };

  const dotPattern = () => {
    if (dots && dotsKey === dpr) return dots;
    const cell = Math.max(2, Math.round(2.2 * dpr));
    const t = document.createElement("canvas");
    t.width = t.height = cell;
    const c = t.getContext("2d")!;
    c.fillStyle = "#000";
    c.beginPath();
    c.arc(cell / 2, cell / 2, cell * 0.27, 0, Math.PI * 2);
    c.fill();
    dots = ctx.createPattern(t, "repeat");
    dotsKey = dpr;
    return dots;
  };

  const buildGlyph = (gw: number, gh: number) => {
    const key = `${gw}x${gh}`;
    if (glyph && glyphKey === key && mask) return glyph;
    if (!mask) return null;
    const g = document.createElement("canvas");
    g.width = Math.max(1, Math.round(gw));
    g.height = Math.max(1, Math.round(gh));
    const c = g.getContext("2d")!;
    c.imageSmoothingQuality = "high";
    c.drawImage(mask, 0, 0, g.width, g.height);
    c.globalCompositeOperation = "source-in";
    const lg = c.createLinearGradient(0, 0, 0, g.height);
    lg.addColorStop(0, "#ffffff");
    lg.addColorStop(1, "#ece6f7");
    c.fillStyle = lg;
    c.fillRect(0, 0, g.width, g.height);
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = radial(c, g.width * 0.3, g.height * 0.22, Math.max(g.width, g.height) * 0.6, "#ffffff", 0.9);
    c.fillRect(0, 0, g.width, g.height);
    c.fillStyle = radial(c, g.width * 0.85, g.height * 0.95, Math.max(g.width, g.height) * 0.55, "#8d6fc4", 0.16);
    c.fillRect(0, 0, g.width, g.height);
    glyph = g;
    glyphKey = key;
    return g;
  };

  /** Luz: manchas de halo ao longo da borda da placa; o miolo é liso e a franja vira meia-tinta. */
  const paintGlow = (
    g: CanvasRenderingContext2D,
    L: number,
    c0: number,
    S: number,
    color: string,
    p: number,
    q: number,
    k: number,
    alphaK: number,
  ) => {
    const half = S / 2;
    const blob = (theta: number, off: number, rad: number, a: number) => {
      if (a <= 0.004) return;
      const rho = rimDistance(half, theta) + off;
      const x = c0 + Math.cos(theta) * rho;
      const y = c0 + Math.sin(theta) * rho;
      const rr = rad * k;
      const grad = g.createRadialGradient(x, y, 0, x, y, rr);
      grad.addColorStop(0, rgba(color, a * alphaK));
      grad.addColorStop(0.45, rgba(color, a * alphaK * 0.42));
      grad.addColorStop(1, rgba(color, 0));
      g.fillStyle = grad;
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    };
    void L;
    if (q <= 0) {
      const phi = Math.PI * sweepOf(p);
      const env = smooth(0, 0.14, p);
      const trail = 1.35;
      const N = 26;
      for (const dir of [1, -1]) {
        for (let i = 0; i < N; i++) {
          const u = i / N;
          const d = u * trail;
          if (d > phi) break;
          blob(START_ANGLE + dir * (phi - d), 0.5 + S * 0.006, S * (0.05 + 0.035 * (1 - u)), env * Math.pow(1 - u, 1.35));
        }
      }
    } else {
      if (k > 1 && q > 0.25) return;
      const spread = 1.2 - 0.55 * q;
      const fade = Math.pow(1 - q, 1.8);
      const N = 17;
      for (let i = 0; i < N; i++) {
        const u = (i / (N - 1)) * 2 - 1;
        blob(START_ANGLE + Math.PI + u * spread, 0.5 + S * (0.006 + 0.2 * q), S * (0.06 + 0.14 * q), fade * Math.pow(1 - Math.abs(u), 0.9));
      }
    }
  };

  const draw = (now: number) => {
    const m = cfg.materials;
    if (!m.length || W < 2) return;
    const dark = cfg.scene === "dark";
    const e = (now - t0) / 1000;
    const dur = Math.max(0.05, cfg.duration);
    const moving = from !== to;
    const p = moving ? clamp01(e / dur) : 1;
    const q = moving ? clamp01((e - dur) / TAIL) : 1;
    const A = m[Math.min(from, m.length - 1)];
    const B = m[Math.min(to, m.length - 1)];
    const k = moving ? easeInOut(p) : 1;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // fundo
    const base = dark ? "#01000b" : "#f8f7fc";
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    const bd = mixHex(dark ? A.backdrop : A.backdropLight, dark ? B.backdrop : B.backdropLight, k);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    for (const [s, t] of [[0.45, 0], [0.51, 0.05], [0.63, 0.24], [0.76, 0.56], [0.89, 0.84], [1, 1]]) {
      bg.addColorStop(s, mixHex(base, bd, t));
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // placa
    const S = cfg.plateSize === "auto" ? Math.min(Math.max(88, Math.min(H * 0.29, W * 0.15)), W * 0.4) : cfg.plateSize;
    const cx = W / 2;
    const cy = H * 0.47;
    const px = cx - S / 2;
    const py = cy - S / 2;
    const r = S * RADIUS_K;

    // luz (atrás da placa)
    if (moving) {
      const R = Math.ceil(S * 2.3);
      const c0 = R / 2;
      const gcol = dark ? B.glow : B.deep;
      for (const [cv, kk, aa] of [[layerA, 1, dark ? 0.7 : 0.4], [layerB, 1.7, dark ? 0.85 : 0.7]] as const) {
        cv.width = Math.ceil(R * dpr);
        cv.height = Math.ceil(R * dpr);
        const g = cv.getContext("2d")!;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, R, R);
        paintGlow(g, R, c0, S, gcol, p, q, kk, aa);
        if (kk > 1) {
          const pat = dotPattern();
          if (pat) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.globalCompositeOperation = "destination-in";
            g.fillStyle = pat;
            g.fillRect(0, 0, cv.width, cv.height);
            g.globalCompositeOperation = "source-over";
          }
        }
        if (kk > 1) ctx.filter = "blur(0.7px)";
        ctx.drawImage(cv, cx - R / 2, cy - R / 2, R, R);
        ctx.filter = "none";
      }
    }

    // sombra da placa
    ctx.save();
    ctx.shadowColor = dark ? "rgba(0,0,0,0.55)" : rgba(mixHex(A.deep, B.deep, k), 0.2);
    ctx.shadowBlur = S * 0.16;
    ctx.shadowOffsetY = S * 0.06;
    roundRectPath(ctx, px, py, S, S, r);
    ctx.fillStyle = mixHex(A.mid, B.mid, k);
    ctx.fill();
    ctx.restore();

    {
      const ps0 = Math.ceil(S * dpr);
      baseLayer.width = baseLayer.height = ps0;
      const bc = baseLayer.getContext("2d")!;
      bc.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintPlate(bc, A, 0, 0, S, true);
      ctx.save();
      ctx.globalAlpha = 0.94;
      ctx.drawImage(baseLayer, px, py, S, S);
      ctx.restore();
    }

    if (moving && p > 0) {
      // vidro: a placa clareia um instante antes da luz passar
      const wash = Math.sin(Math.PI * clamp01(p / 0.34)) * 0.4;
      if (wash > 0.01) {
        ctx.save();
        roundRectPath(ctx, px, py, S, S, r);
        ctx.clip();
        ctx.fillStyle = `rgba(255,255,255,${wash})`;
        ctx.fillRect(px, py, S, S);
        ctx.restore();
      }
      // novo material entra em cunha, pelos dois lados, a partir do canto
      const phi = Math.PI * sweepOf(p);
      const ps = Math.ceil(S * dpr);
      plateLayer.width = plateLayer.height = ps;
      const pc = plateLayer.getContext("2d")!;
      pc.setTransform(dpr, 0, 0, dpr, 0, 0);
      pc.clearRect(0, 0, S, S);
      paintPlate(pc, B, 0, 0, S, true);
      // fronteira suave: sem feather a cunha aparece como polígono
      const f = 0.16;
      const a = (phi / Math.PI) * (0.5 + f) - f * 0.5; // metade da volta (0.5) mais a faixa de suavização
      pc.setTransform(1, 0, 0, 1, 0, 0);
      pc.globalCompositeOperation = "destination-in";
      const cg = pc.createConicGradient(START_ANGLE, ps / 2, ps / 2);
      const STEPS = 28;
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const d = Math.min(t, 1 - t);
        const alpha = 1 - smooth(a, a + f, d);
        cg.addColorStop(t, `rgba(0,0,0,${alpha})`);
      }
      pc.fillStyle = cg;
      pc.fillRect(0, 0, ps, ps);
      pc.globalCompositeOperation = "source-over";
      ctx.save();
      ctx.globalAlpha = 0.94;
      ctx.drawImage(plateLayer, px, py, S, S);
      ctx.restore();

      // reflexo diagonal que acompanha a luz
      const gp = easeInOut(clamp01((p - 0.02) / 0.9));
      const ga = Math.sin(Math.PI * gp);
      if (ga > 0.01) {
        ctx.save();
        roundRectPath(ctx, px, py, S, S, r);
        ctx.clip();
        ctx.translate(cx, cy);
        ctx.rotate(-Math.PI / 4.6);
        const off = (0.55 - gp * 1.1) * S;
        const gl = ctx.createLinearGradient(off - S * 0.24, 0, off + S * 0.24, 0);
        gl.addColorStop(0, "rgba(255,255,255,0)");
        gl.addColorStop(0.3, `rgba(255,255,255,${0.16 * ga})`);
        gl.addColorStop(0.5, `rgba(255,255,255,${0.6 * ga})`);
        gl.addColorStop(0.7, `rgba(255,255,255,${0.16 * ga})`);
        gl.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gl;
        ctx.fillRect(-S, -S, S * 2, S * 2);
        ctx.restore();
      }
    }

    // logo
    const box = S * cfg.logoScale;
    if (mask) {
      const ar = mask.width / mask.height;
      const gw = ar >= 1 ? box : box * ar;
      const gh = ar >= 1 ? box / ar : box;
      const gl = buildGlyph(gw * dpr, gh * dpr);
      if (gl) {
        ctx.save();
        ctx.shadowColor = rgba(mixHex(A.deep, B.deep, k), 0.5);
        ctx.shadowBlur = S * 0.09;
        ctx.shadowOffsetY = S * 0.045;
        ctx.drawImage(gl, cx - gw / 2, cy - gh / 2, gw, gh);
        ctx.restore();
      }
    }

    // a luz também acende a borda da placa
    if (moving) {
      const R = Math.ceil(S * 2.3);
      ctx.save();
      roundRectPath(ctx, px, py, S, S, r);
      ctx.clip();
      ctx.globalAlpha = dark ? 0.5 : 0.28;
      ctx.drawImage(layerA, cx - R / 2, cy - R / 2, R, R);
      ctx.restore();
    }

    if (moving && p >= 1 && q >= 1) {
      from = to;
    }
  };

  const loop = (now: number) => {
    draw(now);
    raf = from !== to ? requestAnimationFrame(loop) : 0;
  };

  const kick = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };

  const ro = new ResizeObserver(() => {
    resize();
    draw(performance.now());
  });
  ro.observe(wrap);
  resize();

  const engine: Engine = {
    setConfig(c) {
      cfg = c;
      draw(performance.now());
    },
    setLogo(m) {
      mask = m;
      glyph = null;
      glyphKey = "";
      draw(performance.now());
    },
    go(next, animate) {
      if (next === to && from === to) {
        draw(performance.now());
        return;
      }
      if (!animate || reduced()) {
        cancelAnimationFrame(raf);
        raf = 0;
        from = to = next;
        draw(performance.now());
        return;
      }
      // se trocar no meio de uma troca, parte do material em que já estava
      from = to;
      to = next;
      t0 = performance.now();
      kick();
    },
  };
  (engine as Engine & { destroy?: () => void }).destroy = () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
  return engine;
}

/* ---------- componente ---------- */

export function LogoSwirl({
  logo,
  materials = ["purple", "metal"],
  value,
  defaultValue = 0,
  onChange,
  autoplay = 0,
  duration = 0.62,
  logoScale = 0.56,
  plateSize = "auto",
  scene = "dark",
  showToggle = true,
  height = "100%",
  className,
  style,
}: LogoSwirlProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toggleRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const firstRef = useRef(true);
  const baseId = useId();

  const [inner, setInner] = useState(defaultValue);
  const resolved = materials.map(resolveMaterial);
  const count = resolved.length;
  const active = Math.max(0, Math.min(count - 1, value ?? inner));
  const matKey = JSON.stringify(resolved);

  const select = useCallback(
    (i: number) => {
      if (i === active) return;
      if (value === undefined) setInner(i);
      onChange?.(i);
    },
    [active, value, onChange],
  );

  // motor: cria uma vez
  useEffect(() => {
    const engine = createEngine(canvasRef.current!, wrapRef.current!);
    engineRef.current = engine;
    return () => {
      (engine as Engine & { destroy?: () => void }).destroy?.();
      engineRef.current = null;
      firstRef.current = true;
    };
  }, []);

  // configuração
  useEffect(() => {
    engineRef.current?.setConfig({
      materials: JSON.parse(matKey) as LogoSwirlMaterial[],
      scene,
      duration,
      logoScale,
      plateSize,
    });
  }, [matKey, scene, duration, logoScale, plateSize]);

  // logo
  useEffect(() => {
    let dead = false;
    const load = (url: string, fallback: boolean) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (dead) return;
        const m = buildMask(img);
        if (m) engineRef.current?.setLogo(m);
        else if (fallback) load(DEFAULT_LOGO, false);
      };
      img.onerror = () => {
        if (!dead && fallback) load(DEFAULT_LOGO, false);
      };
      img.src = url;
    };
    load(logo || DEFAULT_LOGO, !!logo);
    return () => {
      dead = true;
    };
  }, [logo]);

  // troca de material
  useEffect(() => {
    engineRef.current?.go(active, !firstRef.current);
    firstRef.current = false;
  }, [active]);

  // troca sozinha
  const pausedRef = useRef(false);
  useEffect(() => {
    if (!(autoplay > 0) || count < 2) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      select((active + 1) % count);
    }, autoplay * 1000);
    return () => window.clearInterval(id);
  }, [autoplay, count, active, select]);

  // marca deslizante do seletor
  const [mark, setMark] = useState<{ left: number; right: number } | null>(null);
  useEffect(() => {
    const box = toggleRef.current;
    if (!box || !showToggle) return;
    const measure = () => {
      const btn = box.querySelectorAll<HTMLElement>("button")[active];
      if (!btn) return;
      setMark({ left: btn.offsetLeft, right: box.clientWidth - (btn.offsetLeft + btn.offsetWidth) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [active, showToggle, matKey]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (active + 1) % count;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (active - 1 + count) % count;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = count - 1;
    if (next < 0) return;
    e.preventDefault();
    select(next);
    toggleRef.current?.querySelectorAll<HTMLElement>("button")[next]?.focus();
  };

  const dark = scene === "dark";
  const toggleStyle: CSSProperties = {
    position: "absolute",
    bottom: 30,
    left: "50%",
    transform: "translateX(-50%)",
    display: "inline-flex",
    padding: 3,
    borderRadius: 999,
    background: dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.45)",
    boxShadow: dark
      ? "inset 0 0 0 1px rgba(255,255,255,0.14), inset 0 1px 0 rgba(255,255,255,0.08)"
      : "inset 0 0 0 1px rgba(20,10,40,0.1), 0 6px 18px rgba(40,20,80,0.08)",
  };
  const markStyle: CSSProperties = {
    position: "absolute",
    top: 3,
    bottom: 3,
    left: mark?.left ?? 0,
    right: mark?.right ?? 0,
    opacity: mark ? 1 : 0,
    borderRadius: 999,
    background: dark ? "rgba(255,255,255,0.13)" : "#fff",
    boxShadow: dark
      ? "inset 0 0 0 1px rgba(255,255,255,0.16), 0 4px 14px rgba(0,0,0,0.18)"
      : "inset 0 0 0 1px rgba(20,10,40,0.08), 0 3px 10px rgba(40,20,80,0.12)",
    transition: "left .34s cubic-bezier(.3,.7,.2,1), right .34s cubic-bezier(.3,.7,.2,1)",
    pointerEvents: "none",
  };

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: "relative", overflow: "hidden", minHeight: 300, height, width: "100%", ...style }}
      onPointerEnter={() => (pausedRef.current = true)}
      onPointerLeave={() => (pausedRef.current = false)}
      onFocusCapture={() => (pausedRef.current = true)}
      onBlurCapture={() => (pausedRef.current = false)}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
      {showToggle && count > 1 && (
        <div
          ref={toggleRef}
          role="radiogroup"
          aria-label="Material do ícone"
          style={toggleStyle}
          onKeyDown={onKey}
        >
          <span aria-hidden="true" style={markStyle} />
          {resolved.map((mat, i) => {
            const on = i === active;
            return (
              <button
                key={`${baseId}-${i}`}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                onClick={() => select(i)}
                style={{
                  position: "relative",
                  border: 0,
                  background: "transparent",
                  borderRadius: 999,
                  padding: "7px 15px",
                  fontFamily: "inherit",
                  fontSize: 13.5,
                  lineHeight: 1.2,
                  fontWeight: on ? 600 : 500,
                  cursor: "pointer",
                  outlineOffset: 2,
                  transition: "color .25s",
                  color: dark
                    ? on ? "#fff" : "rgba(255,255,255,0.5)"
                    : on ? "rgb(18,12,34)" : "rgba(20,14,36,0.5)",
                }}
              >
                {mat.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
