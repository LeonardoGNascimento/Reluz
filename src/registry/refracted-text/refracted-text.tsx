"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export type RefractedTextEase =
  | "power4.out"
  | "power3.out"
  | "power2.out"
  | "power1.out"
  | "expo.out"
  | "sine.out"
  | "sine.inOut"
  | "none";

export type RefractedTextProps = {
  /** Palavra curta funciona melhor para letras grandes. */
  text?: string;
  /** "dark" e "light" fixam a paleta; "auto" segue a cor herdada do texto. */
  theme?: "dark" | "light" | "auto";
  /** Cor CSS do vidro de cima. "auto" usa a paleta do tema. */
  topColor?: string;
  /** Cor CSS do vidro de baixo. "auto" usa a paleta do tema. */
  bottomColor?: string;
  /** Cor CSS do feixe e dos realces das bordas. "auto" usa a luz original. */
  beamColor?: string;
  /** Cada letra sobe até o lugar com um atraso entre elas. */
  reveal?: boolean;
  /** Tempo total, em segundos, da primeira letra começar até a última assentar. */
  liftDuration?: number;
  /** Atraso total, em segundos, entre a primeira e a última letra. */
  stagger?: number;
  /** Curva da subida de cada letra. */
  ease?: RefractedTextEase;
  /** Ligado, o feixe acompanha cada letra enquanto ela sobe. */
  beamFollowsLift?: boolean;
  /** Desligado, o feixe já aparece assentado, sem varrer o texto. */
  animateBeam?: boolean;
  /** Segundos que o feixe leva para cruzar a palavra na entrada. */
  openingDuration?: number;
  /** Segundos de um ciclo completo da luz (só continua depois da entrada sem `reveal`). */
  duration?: number;
  /** Brilho do raio branco e das cores do espectro. */
  intensity?: number;
  /** Cor CSS do raio quente do espectro. */
  spectrumWarmColor?: string;
  /** Cor CSS do raio do meio do espectro. */
  spectrumMiddleColor?: string;
  /** Cor CSS do raio frio do espectro. */
  spectrumCoolColor?: string;
  /** Área que as três cores do espectro cobrem dentro do vidro. */
  dispersion?: number;
  /** Força das cores do espectro, sem mexer no raio branco. */
  colorIntensity?: number;
  /** Altura do feixe (0 topo, 1 base). Com `fixedBeam` é onde ele fica. */
  beamPosition?: number;
  /** Prende o feixe em `beamPosition` até o cursor mexer nele. */
  fixedBeam?: boolean;
  /** Congela o ciclo automático da luz; o cursor ainda entorta o raio. */
  paused?: boolean;
  /** O cursor conduz o raio inteiro. Desligado, ele só entorta o raio ao redor. */
  cursorMovesBeam?: boolean;
  /** Tamanho máximo das letras (CSS). Encolhe para caber na largura. */
  fontSize?: string;
  fontFamily?: string;
  fontWeight?: number;
  /** Engorda o contorno das letras, em % do corpo da fonte. */
  extraBold?: number;
  /** Altura das letras em % da natural (comprime sem mudar a largura). */
  fontHeight?: number;
  /** Arredondamento dos cantos, em % do corpo da fonte. */
  cornerRounding?: number;
  /** Espaçamento entre letras (CSS). "normal" usa o da fonte. */
  letterSpacing?: string;
  /** Quadra as curvas das letras (0 mantém a fonte, 1 deixa bem quadrado). */
  squareness?: number;
  className?: string;
  style?: CSSProperties;
};

type Rgb = [number, number, number];
type Layout = {
  chars: string[];
  xs: number[];
  w0: number;
  h0: number;
  pad: number;
  left: number;
  asc: number;
  fh: number;
  fs: number;
  stroke: number;
};

const MAX_CHARS = 32;
const DEFAULT_FONT = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

const EASES: Record<RefractedTextEase, (t: number) => number> = {
  "power4.out": (t) => 1 - Math.pow(1 - t, 5),
  "power3.out": (t) => 1 - Math.pow(1 - t, 4),
  "power2.out": (t) => 1 - Math.pow(1 - t, 3),
  "power1.out": (t) => 1 - Math.pow(1 - t, 2),
  "expo.out": (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  "sine.out": (t) => Math.sin((t * Math.PI) / 2),
  "sine.inOut": (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  none: (t) => t,
};

const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform int uN;
uniform float uBounds[33];
uniform float uLift[32];
uniform float uDepth[32];
uniform float uBeamY;
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uBeam;
uniform vec3 uWarm;
uniform vec3 uMid;
uniform vec3 uCool;
uniform vec3 uRim;
uniform vec3 uPtr;
uniform float uIntensity;
uniform float uDisp;
uniform float uColorI;
uniform float uFollow;
uniform float uLight;
out vec4 outColor;

vec3 m(vec2 p) {
  if (p.y < 0.0 || p.y > 1.0) return vec3(0.0);
  return texture(uMask, p).rgb;
}

void main() {
  vec2 px = 1.0 / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 uv = vec2(gl_FragCoord.x * px.x, 1.0 - gl_FragCoord.y * px.y);

  int ci = 0;
  for (int i = 0; i < 31; i++) {
    if (i >= uN - 1) break;
    if (uv.x >= uBounds[i + 1]) ci = i + 1;
  }
  float L = uLift[ci];
  float D = uDepth[ci];
  vec2 p = vec2(uv.x, uv.y - L);
  vec3 s = m(p);
  float cov = s.r;

  // cópias empilhadas embaixo da letra enquanto ela sobe
  float stackA = 0.0;
  float stackK = 0.0;
  if (D > 0.0008) {
    for (int k = 1; k <= 8; k++) {
      float a = m(vec2(uv.x, uv.y - L - D * float(k) / 8.0)).r;
      if (a > 0.5 && stackA < 0.5) { stackA = a; stackK = float(k); }
    }
  }

  float yy = mix(uv.y, p.y, uFollow);
  vec3 glass = mix(uTop, uBottom, pow(smoothstep(0.1, 1.0, yy), 1.05));

  // gradientes: d1 = chanfro curto, d2 = chanfro largo (refração)
  vec2 o1 = 2.0 * px;
  vec2 o2 = 5.0 * px;
  vec2 d1 = vec2(m(p + vec2(o1.x, 0.0)).g - m(p - vec2(o1.x, 0.0)).g,
                 m(p + vec2(0.0, o1.y)).g - m(p - vec2(0.0, o1.y)).g);
  vec2 d2 = vec2(m(p + vec2(o2.x, 0.0)).b - m(p - vec2(o2.x, 0.0)).b,
                 m(p + vec2(0.0, o2.y)).b - m(p - vec2(0.0, o2.y)).b);
  float bevel = 1.0 - smoothstep(0.5, 0.92, s.g);
  vec2 n1 = clamp(-d1 * 3.0, -1.0, 1.0);
  vec2 n2 = clamp(-d2 * 16.0, -1.0, 1.0);

  // feixe: curva local perto do cursor
  float by = uBeamY;
  float dxH = (uv.x - uPtr.x) * aspect;
  by += uPtr.z * exp(-dxH * dxH / 0.9) * (uPtr.y - uBeamY) * 0.75;
  float dy = uv.y - by;
  if (uFollow > 0.5) dy = p.y - by;

  float nx = n2.x;
  float ex = abs(nx);
  float edge = clamp(length(n2) * 1.15, 0.0, 1.0);
  float off = nx * uDisp * 0.11;
  float gw = exp(-pow((dy + off) / 0.075, 2.0));
  float gc = exp(-pow((dy - off) / 0.075, 2.0));
  float gm = exp(-pow(dy / 0.07, 2.0));
  float core = exp(-pow(dy / 0.045, 2.0));
  float band = exp(-pow(dy / 0.16, 2.0));

  vec3 spec = (uWarm * gw + uCool * gc + uMid * gm * 0.55) * uColorI * (0.03 + 1.0 * pow(ex, 0.8));
  vec3 beam = uBeam * (core * (0.035 + 1.0 * edge) + band * (0.03 + 0.14 * edge)) * uIntensity + spec * uIntensity * 0.9;
  beam += uBeam * pow(ex, 1.6) * exp(-pow(dy / 0.09, 2.0)) * 0.35 * uIntensity;
  beam = clamp(beam, 0.0, 1.0);

  vec3 col = glass;
  col += n1.y * bevel * 0.1;
  col = 1.0 - (1.0 - col) * (1.0 - beam);

  float rim = (1.0 - smoothstep(0.5, 0.6, s.g)) * cov;
  vec3 rimCol = mix(uRim, uBeam, clamp(core * 0.9 + band * 0.25, 0.0, 1.0) * (1.0 - uLight * 0.6));
  col = mix(col, rimCol, rim * 0.8);

  vec3 stackCol = mix(vec3(0.92), vec3(0.46), stackK / 8.0);
  stackCol = mix(stackCol, uRim, uLight * 0.7);
  float sa = stackA * (1.0 - cov);
  vec3 rgb = col * cov + stackCol * sa;
  float a = cov + sa;
  outColor = vec4(rgb, a);
}`;

function parseLen(v: string | undefined, em: number): number {
  if (!v || v === "normal") return 0;
  const n = parseFloat(v);
  if (Number.isNaN(n)) return 0;
  return /em$/.test(v.trim()) ? n * em : n;
}

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src.slice();
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const inv = 1 / (2 * r + 1);
  const pass = (a: Float32Array, b: Float32Array, horizontal: boolean) => {
    const len = horizontal ? w : h;
    const lines = horizontal ? h : w;
    const stride = horizontal ? 1 : w;
    const step = horizontal ? w : 1;
    for (let l = 0; l < lines; l++) {
      const base = l * step;
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += i >= 0 && i < len ? a[base + i * stride] : 0;
      for (let i = 0; i < len; i++) {
        b[base + i * stride] = acc * inv;
        const add = i + r + 1;
        const del = i - r;
        acc += (add < len ? a[base + add * stride] : 0) - (del >= 0 ? a[base + del * stride] : 0);
      }
    }
  };
  let cur = src;
  for (let k = 0; k < 3; k++) {
    pass(cur, tmp, true);
    pass(tmp, out, false);
    cur = out;
  }
  return out;
}

function toRgb(ctx: CanvasRenderingContext2D, css: string, fallback: Rgb): Rgb {
  try {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    if (d[3] === 0) return fallback;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  } catch {
    return fallback;
  }
}

const PALETTE = {
  dark: { top: [0.118, 0.125, 0.14], bottom: [0.83, 0.84, 0.86], rim: [0.97, 0.97, 0.98] },
  light: { top: [0.3, 0.32, 0.36], bottom: [0.93, 0.94, 0.95], rim: [0.1, 0.11, 0.13] },
} as const;
const SPECTRUM = {
  warm: [1.0, 0.7, 0.42] as Rgb,
  mid: [0.9, 0.93, 1.0] as Rgb,
  cool: [0.42, 0.66, 1.0] as Rgb,
  beam: [1, 1, 1] as Rgb,
};

/**
 * Letras de vidro com elevação por caractere e um feixe refratado que varre a palavra.
 * Desenhado em WebGL2 puro; o texto fica acessível via aria-label.
 */
export function RefractedText({
  text = "PRO",
  theme = "dark",
  topColor = "auto",
  bottomColor = "auto",
  beamColor = "auto",
  reveal = true,
  liftDuration = 1.75,
  stagger = 0.55,
  ease = "power4.out",
  beamFollowsLift = false,
  animateBeam = true,
  openingDuration = 6.9,
  duration = 13.2,
  intensity = 1.2,
  spectrumWarmColor = "auto",
  spectrumMiddleColor = "auto",
  spectrumCoolColor = "auto",
  dispersion = 1,
  colorIntensity = 1,
  beamPosition = 0.5,
  fixedBeam = false,
  paused = false,
  cursorMovesBeam = false,
  fontSize = "400px",
  fontFamily = DEFAULT_FONT,
  fontWeight = 900,
  extraBold = 2.25,
  fontHeight = 80,
  cornerRounding = 1,
  letterSpacing = "normal",
  squareness = 0.35,
  className,
  style,
}: RefractedTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({
    theme, topColor, bottomColor, beamColor, reveal, liftDuration, stagger, ease, beamFollowsLift,
    animateBeam, openingDuration, duration, intensity, spectrumWarmColor, spectrumMiddleColor,
    spectrumCoolColor, dispersion, colorIntensity, beamPosition, fixedBeam, paused, cursorMovesBeam,
  });
  const api = useRef<{ dirty: () => void } | null>(null);

  useEffect(() => {
    live.current = {
      theme, topColor, bottomColor, beamColor, reveal, liftDuration, stagger, ease, beamFollowsLift,
      animateBeam, openingDuration, duration, intensity, spectrumWarmColor, spectrumMiddleColor,
      spectrumCoolColor, dispersion, colorIntensity, beamPosition, fixedBeam, paused, cursorMovesBeam,
    };
    api.current?.dirty();
  });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fsh = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fsh || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fsh);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const U: Record<string, WebGLUniformLocation | null> = {};
    for (const n of [
      "uMask", "uRes", "uN", "uBounds", "uLift", "uDepth", "uBeamY", "uTop", "uBottom", "uBeam", "uWarm",
      "uMid", "uCool", "uRim", "uPtr", "uIntensity", "uDisp", "uColorI", "uFollow", "uLight",
    ]) U[n] = gl.getUniformLocation(prog, n);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uMask, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const scratch = document.createElement("canvas");
    scratch.width = 1;
    scratch.height = 1;
    const sctx = scratch.getContext("2d", { willReadFrequently: true });
    const mctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!sctx || !mctx) return;

    // ---- estado ----
    let layout: Layout | null = null;
    let ready = false;
    let visible = true;
    let needs = true;
    let raf = 0;
    let last = 0;
    let tLift = 0;
    let tBeam = 0;
    let beamNow = 0.4;
    const ptr = { x: 0.5, y: 0.5, k: 0, tx: 0.5, ty: 0.5, tk: 0 };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let boundsArr = new Float32Array(33);
    const liftArr = new Float32Array(MAX_CHARS);
    const depthArr = new Float32Array(MAX_CHARS);
    let nChars = 0;

    const measure = () => {
      const fsCss = (() => {
        const n = parseFloat(fontSize);
        if (Number.isNaN(n)) return 400;
        return /em$/.test(fontSize.trim()) ? n * 16 : /rem$/.test(fontSize.trim()) ? n * 16 : n;
      })();
      const fs = Math.max(8, fsCss);
      mctx.font = `${fontWeight} ${fs}px ${fontFamily}`;
      const chars = Array.from(text || " ").slice(0, MAX_CHARS);
      const ls = parseLen(letterSpacing, fs);
      const xs: number[] = [];
      for (let i = 0; i < chars.length; i++) xs.push(mctx.measureText(chars.slice(0, i).join("")).width + i * ls);
      const tm = mctx.measureText(chars.join(""));
      const asc = tm.actualBoundingBoxAscent;
      const desc = tm.actualBoundingBoxDescent;
      const left = tm.actualBoundingBoxLeft;
      const inkW = left + tm.actualBoundingBoxRight + (chars.length - 1) * ls;
      const stroke = (extraBold / 100) * fs * 1.2;
      const pad = stroke / 2 + 1;
      const fh = Math.max(0.1, fontHeight / 100);
      const w0 = Math.max(4, inkW + pad * 2);
      const h0 = Math.max(4, (asc + desc) * fh + pad * 2);
      layout = { chars, xs, w0, h0, pad, left, asc, fh, fs, stroke };
      root.style.aspectRatio = `${w0} / ${h0}`;
      root.style.maxWidth = `${w0}px`;
    };

    const buildMask = () => {
      if (!layout) return;
      const { chars, xs, w0, h0, pad, left, asc, fh, fs, stroke } = layout;
      const cssW = root.clientWidth;
      if (cssW < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = cssW / w0;
      const wp = Math.max(2, Math.round(cssW * dpr));
      const hp = Math.max(2, Math.round(h0 * s * dpr));
      const k = wp / w0;

      const mc = mctx.canvas;
      mc.width = wp;
      mc.height = hp;
      mctx.clearRect(0, 0, wp, hp);
      mctx.setTransform(k, 0, 0, k * fh, k * (pad + left), k * pad + k * asc * fh);
      mctx.font = `${fontWeight} ${fs}px ${fontFamily}`;
      mctx.textBaseline = "alphabetic";
      mctx.fillStyle = "#fff";
      mctx.strokeStyle = "#fff";
      mctx.lineJoin = "miter";
      mctx.miterLimit = 3;
      mctx.lineWidth = stroke;
      for (let i = 0; i < chars.length; i++) {
        mctx.fillText(chars[i], xs[i], 0);
        if (stroke > 0.01) mctx.strokeText(chars[i], xs[i], 0);
      }
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      const img = mctx.getImageData(0, 0, wp, hp).data;
      let a: Float32Array = new Float32Array(wp * hp);
      for (let i = 0; i < a.length; i++) a[i] = img[i * 4 + 3] / 255;


      // quadra as curvas: remapeia cada letra dentro da própria caixa de tinta
      if (squareness > 0.01) {
        const nExp = 1 + squareness * 1.0;
        const src = a;
        const dst = new Float32Array(a.length);
        for (let i = 0; i < chars.length; i++) {
          const c0 = Math.max(0, Math.floor(i === 0 ? 0 : k * (pad + left + xs[i])));
          const c1 = Math.min(wp, Math.ceil(i === chars.length - 1 ? wp : k * (pad + left + xs[i + 1])));
          let x0 = c1, x1 = c0, y0 = hp, y1 = 0;
          for (let y = 0; y < hp; y++)
            for (let x = c0; x < c1; x++)
              if (src[y * wp + x] > 0.5) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
              }
          if (x1 <= x0 || y1 <= y0) continue;
          const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2;
          const hw = (x1 - x0 + 1) / 2, hh = (y1 - y0 + 1) / 2;
          for (let y = y0; y <= y1; y++) {
            const v = (y + 0.5 - cy) / hh;
            const sy = cy + Math.sign(v) * Math.pow(Math.abs(v), nExp) * hh - 0.5;
            const iy = Math.floor(sy), fy = sy - iy;
            for (let x = x0; x <= x1; x++) {
              const u = (x + 0.5 - cx) / hw;
              const sx = cx + Math.sign(u) * Math.pow(Math.abs(u), nExp) * hw - 0.5;
              const ix = Math.floor(sx), fx = sx - ix;
              const at = (xx: number, yy: number) =>
                xx < c0 || xx >= c1 || yy < 0 || yy >= hp ? 0 : src[yy * wp + xx];
              dst[y * wp + x] =
                (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) +
                (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
            }
          }
        }
        a = dst;
      }

      // arredonda os cantos: borra e volta a endurecer a borda
      const rr = Math.round((cornerRounding / 100) * fs * s * dpr * 1.6);
      if (rr >= 1) {
        const b = boxBlur(a, wp, hp, rr);
        const f = Math.max(2, 2.5 * rr * 0.87);
        for (let i = 0; i < a.length; i++) a[i] = Math.min(1, Math.max(0, (b[i] - 0.5) * f + 0.5));
      }
      const g1 = boxBlur(a, wp, hp, Math.max(2, Math.round(hp * 0.03)));
      const g2 = boxBlur(a, wp, hp, Math.max(4, Math.round(hp * 0.16)));
      const out = new Float32Array(wp * hp * 4);
      for (let i = 0; i < a.length; i++) {
        out[i * 4] = a[i];
        out[i * 4 + 1] = g1[i];
        out[i * 4 + 2] = g2[i];
        out[i * 4 + 3] = 1;
      }
      canvas.width = wp;
      canvas.height = hp;
      gl.viewport(0, 0, wp, hp);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, wp, hp, 0, gl.RGBA, gl.FLOAT, out);

      nChars = chars.length;
      boundsArr = new Float32Array(33);
      for (let i = 0; i < chars.length; i++) boundsArr[i] = i === 0 ? 0 : (pad + left + xs[i]) / w0;
      boundsArr[chars.length] = 1;
      gl.uniform1fv(U.uBounds, boundsArr);
      gl.uniform1i(U.uN, nChars);
      gl.uniform2f(U.uRes, wp, hp);
      ready = true;
      needs = true;
    };

    const resolveTheme = (): "dark" | "light" => {
      const t = live.current.theme;
      if (t === "dark" || t === "light") return t;
      const c = getComputedStyle(root).color.match(/[\d.]+/g);
      if (!c) return "dark";
      const lum = (0.2126 * +c[0] + 0.7152 * +c[1] + 0.0722 * +c[2]) / 255;
      return lum > 0.5 ? "dark" : "light";
    };

    const color = (css: string, fb: Rgb): Rgb => (css === "auto" || !css ? fb : toRgb(sctx, css, fb));

    const render = () => {
      if (!ready) return;
      const P = live.current;
      const th = resolveTheme();
      const pal = PALETTE[th];
      gl.uniform3fv(U.uTop, color(P.topColor, [...pal.top] as Rgb));
      gl.uniform3fv(U.uBottom, color(P.bottomColor, [...pal.bottom] as Rgb));
      gl.uniform3fv(U.uBeam, color(P.beamColor, SPECTRUM.beam));
      gl.uniform3fv(U.uWarm, color(P.spectrumWarmColor, SPECTRUM.warm));
      gl.uniform3fv(U.uMid, color(P.spectrumMiddleColor, SPECTRUM.mid));
      gl.uniform3fv(U.uCool, color(P.spectrumCoolColor, SPECTRUM.cool));
      gl.uniform3fv(U.uRim, [...pal.rim]);
      gl.uniform1f(U.uLight, th === "light" ? 1 : 0);
      gl.uniform1f(U.uIntensity, P.intensity);
      gl.uniform1f(U.uDisp, P.dispersion);
      gl.uniform1f(U.uColorI, P.colorIntensity);
      gl.uniform1f(U.uFollow, P.beamFollowsLift ? 1 : 0);
      gl.uniform1f(U.uBeamY, beamNow);
      gl.uniform3f(U.uPtr, ptr.x, ptr.y, P.cursorMovesBeam ? 0 : ptr.k);
      gl.uniform1fv(U.uLift, liftArr);
      gl.uniform1fv(U.uDepth, depthArr);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const step = (dt: number) => {
      const P = live.current;
      const still = reduced.matches;
      const easeFn = EASES[P.ease] ?? EASES["power4.out"];
      let busy = false;

      // subida das letras
      tLift += dt;
      const n = Math.max(1, nChars);
      const dur = Math.max(0.01, P.liftDuration - P.stagger);
      for (let i = 0; i < MAX_CHARS; i++) {
        if (!P.reveal || still || i >= n) {
          liftArr[i] = 0;
          depthArr[i] = 0;
          continue;
        }
        const delay = n > 1 ? (i / (n - 1)) * P.stagger : 0;
        const p = Math.min(1, Math.max(0, (tLift - delay) / dur));
        const e = easeFn(p);
        liftArr[i] = (1 - e) * 1.2;
        depthArr[i] = 0.1 * (1 - e);
        if (p < 1) busy = true;
      }

      // feixe
      if (!P.paused) tBeam += dt;
      const rest = P.fixedBeam ? P.beamPosition : P.beamPosition - 0.02;
      let by = rest;
      if (P.animateBeam && !P.fixedBeam && !still) {
        const op = Math.min(1, tBeam / Math.max(0.01, P.openingDuration));
        by = rest - 0.5 * Math.pow(1 - op, 5);
        if (op < 1 && !P.paused) busy = true;
        if (!P.reveal) {
          by += 0.07 * Math.sin((tBeam / Math.max(0.1, P.duration)) * Math.PI * 2);
          if (!P.paused) busy = true;
        }
      }

      // cursor
      ptr.k += (ptr.tk - ptr.k) * Math.min(1, dt * 8);
      ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 14);
      ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 14);
      if (Math.abs(ptr.tk - ptr.k) > 0.002 || (ptr.tk > 0 && Math.abs(ptr.ty - ptr.y) > 0.002)) busy = true;
      if (P.cursorMovesBeam && ptr.k > 0.01) by += ptr.k * (ptr.y - by);

      if (Math.abs(by - beamNow) > 1e-4) busy = true;
      beamNow = by;
      return busy;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const busy = step(dt);
      if (busy || needs) {
        render();
        needs = false;
      }
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      needs = true;
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    api.current = { dirty: kick };

    // ---- observadores ----
    let lastW = 0;
    const ro = new ResizeObserver(() => {
      const w = root.clientWidth;
      if (Math.abs(w - lastW) < 1) return;
      lastW = w;
      buildMask();
      kick();
    });
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (r.width < 1) return;
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const near = x > -0.15 && x < 1.15 && y > -0.6 && y < 1.6;
      if (near && !reduced.matches) {
        if (ptr.tk === 0) {
          ptr.x = x;
          ptr.y = y;
        }
        ptr.tx = x;
        ptr.ty = y;
        ptr.tk = 1;
      } else ptr.tk = 0;
      kick();
    };
    const onLeave = () => {
      ptr.tk = 0;
      kick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    const mo = new MutationObserver(kick);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const onMq = () => {
      tLift = 0;
      tBeam = 0;
      kick();
    };
    reduced.addEventListener("change", onMq);
    const onCtxLost = (e: Event) => e.preventDefault();
    canvas.addEventListener("webglcontextlost", onCtxLost);

    measure();
    lastW = root.clientWidth;
    buildMask();
    ro.observe(root);
    io.observe(root);
    kick();

    let cancelled = false;
    const onFonts = () => {
      if (cancelled) return;
      measure();
      buildMask();
      kick();
    };
    document.fonts?.addEventListener("loadingdone", onFonts);
    document.fonts?.load(`${fontWeight} 64px ${fontFamily}`, text).then(() => {
      if (cancelled) return;
      measure();
      buildMask();
      kick();
    }).catch(() => {});

    return () => {
      cancelled = true;
      document.fonts?.removeEventListener("loadingdone", onFonts);
      api.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      reduced.removeEventListener("change", onMq);
      canvas.removeEventListener("webglcontextlost", onCtxLost);
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fsh);
    };
  }, [text, fontSize, fontFamily, fontWeight, extraBold, fontHeight, cornerRounding, letterSpacing, squareness]);

  return (
    <span
      ref={rootRef}
      role="img"
      aria-label={text}
      className={className}
      style={{
        display: "block",
        width: "100%",
        aspectRatio: "4.2 / 1",
        ...style,
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" style={{ display: "block", width: "100%", height: "100%" }} />
    </span>
  );
}
