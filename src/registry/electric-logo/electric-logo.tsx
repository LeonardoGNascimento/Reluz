"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export type ElectricLogoProps = {
  /** URL de qualquer imagem. SVG/PNG transparente é traçado pelo alpha; imagem opaca, removendo a cor de fundo. Sem valor, usa um ícone de exemplo. */
  src?: string;
  /** Cor do núcleo quente de cada fio. */
  color?: string;
  /** Cor do brilho ao redor dos fios, do bloom e do preenchimento. */
  glowColor?: string;
  /** Tamanho do logo como fração do contêiner. */
  scale?: number;
  /** Brilho geral do efeito. */
  intensity?: number;
  /** Intensidade do halo ao redor dos fios e do bloom suave. */
  glow?: number;
  /** Largura do fio principal, em px. */
  thickness?: number;
  /** Quantidade de filamentos que traçam o contorno (1 a 6). */
  strands?: number;
  /** Quanto os fios balançam longe do contorno. */
  bend?: number;
  /** Tamanho do amassado fino ao longo de cada fio e arco. */
  crackle?: number;
  /** Frequência dos arcos que saltam da borda. 0 desativa. */
  arcs?: number;
  /** Quanto o efeito pulsa e cada fio cintila. */
  flicker?: number;
  /** Brilho translúcido dentro da forma, mais forte perto das bordas. */
  fill?: number;
  /** Velocidade da animação. 0 congela. */
  speed?: number;
  /** Liga a carga no hover e a rajada no clique. */
  interactive?: boolean;
  /** Força da carga ao redor do cursor. 0 desativa. */
  cursorIntensity?: number;
  /** Raio da área carregada ao redor do cursor, em px. */
  cursorRadius?: number;
  /** Fundo sobre o qual o logo fica. "auto" segue a classe `dark` do <html>. */
  theme?: "auto" | "dark" | "light";
  /** Chamado logo após cada frame. Copie o canvas de forma síncrona. */
  onRender?: (canvas: HTMLCanvasElement) => void;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 100 100">
<defs><mask id="m"><rect width="100" height="100" fill="#fff"/>
<circle cx="63" cy="37" r="13" fill="#000"/>
<circle cx="35" cy="66" r="6.5" fill="#000"/>
</mask></defs>
<circle cx="50" cy="50" r="49" fill="#000" mask="url(#m)"/></svg>`,
  );

const MAX_ARCS = 8;
const MAX_STRANDS = 6;

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime;
uniform sampler2D uSdf;
uniform vec2 uCenter;
uniform float uBox, uTexScale;
uniform vec3 uCore, uGlow;
uniform float uIntensity, uGlowAmt, uThick, uStrands, uBend, uCrackle, uFlicker, uFill, uLight;
uniform vec3 uCursor;
uniform float uCursorR;
uniform vec4 uClick;
uniform vec4 uArcA[${MAX_ARCS}];
uniform vec4 uArcB[${MAX_ARCS}];
out vec4 o;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 7.3) + 0.15 * vnoise(p * 4.3 + 2.9);
}
float sd(vec2 p) {
  vec2 uv = (p - uCenter) / uBox + 0.5;
  float d = texture(uSdf, clamp(uv, 0.0, 1.0)).r * uTexScale;
  vec2 q = abs(p - uCenter) - uBox * 0.5;
  return d + length(max(q, 0.0));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  float d = sd(p);

  float cd = length(p - uCursor.xy);
  float cf = 1.0 - smoothstep(0.0, uCursorR, cd);
  float c = uCursor.z * cf * cf * (3.0 - 2.0 * cf);

  float ring = 0.0;
  if (uClick.z >= 0.0) {
    float r = uClick.z * 560.0;
    float x = (length(p - uClick.xy) - r) / 46.0;
    ring = exp(-x * x) * exp(-uClick.z * 2.4) * uClick.w;
  }

  float pulse = 1.0 + uFlicker * (0.22 * sin(uTime * 7.0) + 0.5 * (vnoise(vec2(uTime * 3.0, 4.1)) - 0.5));
  float core = 0.0;
  float halo = 0.0;

  float reach = 46.0 + uBend * 30.0 + c * 30.0;
  if (abs(d) < reach) {
    for (int i = 0; i < ${MAX_STRANDS}; i++) {
      float fi = float(i);
      float on = clamp(uStrands - fi, 0.0, 1.0);
      if (on <= 0.0) break;
      float seed = fi * 17.31;
      float amp = (i == 0 ? 1.0 : 1.7 + 0.7 * fi) * uBend * 7.5 * (1.0 + 2.4 * c + 0.8 * ring);
      vec2 dir = vec2(cos(seed), sin(seed));
      vec2 q = p * (0.012 + 0.002 * fi) + dir * (uTime * (0.45 + 0.1 * fi)) + vec2(seed, seed * 0.37);
      float wob = (fbm(q) - 0.5) * 2.0 * amp;
      float cr = (vnoise(p * 0.11 + dir * uTime * 2.6 + seed) - 0.5) * 2.0 * uCrackle * 0.9 * (1.0 + c);
      float f = d - wob - cr;
      float gm = clamp(length(vec2(dFdx(f), dFdy(f))) * uDpr, 0.8, 3.5);
      float dist = abs(f) / gm;
      float flow = vnoise(p * 0.017 + dir * uTime * 0.8 + seed * 1.7);
      float w = uThick * (i == 0 ? 1.0 : 0.55) * (0.55 + 0.95 * flow) * (1.0 + 0.6 * c + 0.9 * ring);
      float vis = i == 0 ? 1.0 : smoothstep(0.32, 0.6, vnoise(p * 0.011 + vec2(seed, uTime * 0.28)));
      float fl = 1.0 + uFlicker * (vnoise(vec2(uTime * 9.0 + seed, fi * 3.3 + p.x * 0.01)) - 0.5) * 1.6;
      float k = vis * fl * on * (1.0 + 0.8 * c + 1.2 * ring);
      core += exp(-dist * dist / (w * w * 1.7 + 0.05)) * k * (i == 0 ? 1.0 : 0.7);
      halo += exp(-dist / (w * 2.6 + 1.5)) * 0.22 * k;
    }
  }

  for (int i = 0; i < ${MAX_ARCS}; i++) {
    float life = uArcB[i].x;
    if (life < 0.0 || life > 1.0) continue;
    vec2 A = uArcA[i].xy, B = uArcA[i].zw;
    vec2 v = B - A;
    float len = max(length(v), 1.0);
    vec2 n = v / len, pd = vec2(-n.y, n.x);
    float s = clamp(dot(p - A, v) / (len * len), 0.0, 1.0);
    float env = sin(3.14159 * s);
    float j = (vnoise(vec2(s * len * 0.085, uArcB[i].y + floor(uTime * 14.0))) - 0.5) * 2.0;
    float disp = uArcB[i].z * 4.0 * s * (1.0 - s) + j * (3.0 + 4.0 * uCrackle) * env;
    float dist = length(p - (A + v * s + pd * disp));
    float a = pow(sin(3.14159 * life), 0.6) * (0.7 + 0.5 * hash(vec2(floor(uTime * 20.0), uArcB[i].y)));
    float w = max(uThick * 0.75, 0.9);
    core += exp(-dist * dist / (w * w * 0.7)) * a * 0.9;
    halo += exp(-dist / (w * 4.0 + 2.0)) * 0.3 * a;
  }

  float ad = abs(d);
  float bloom = exp(-ad / 26.0) * 0.1 + exp(-ad / 7.0) * 0.08;
  bloom += c * exp(-ad / 20.0) * 0.45 + ring * exp(-ad / 22.0) * 0.6;
  float inside = d < 0.0 ? 1.0 : 0.0;
  float fillTerm = uFill * inside * (0.16 + 0.55 * exp(d / 16.0));

  float haloT = (halo * uGlowAmt + bloom * uGlowAmt) * pulse;
  float coreT = core * pulse;

  vec4 col;
  if (uLight < 0.5) {
    vec3 L = uGlow * (haloT * 2.1 + fillTerm) + uCore * coreT * 1.3 + vec3(1.0) * pow(coreT, 2.0) * 0.9;
    L = (1.0 - exp(-L * uIntensity * 1.3));
    L = max(L + (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * (L * 1.5 / 255.0 + 0.8 / 255.0) * step(0.0015, max(L.r, max(L.g, L.b))), 0.0);
    col = vec4(L, max(L.r, max(L.g, L.b)));
  } else {
    float aG = 1.0 - exp(-(haloT * 1.7 + fillTerm * 0.8) * uIntensity);
    float aC = 1.0 - exp(-coreT * 1.1 * uIntensity);
    float aW = clamp(pow(coreT * uIntensity, 3.6) * 0.55, 0.0, 1.0);
    vec4 acc = vec4(uGlow * aG, aG);
    acc = vec4(uCore * aC * 0.9, aC * 0.9) + acc * (1.0 - aC * 0.9);
    acc = vec4(vec3(1.0) * aW, aW) + acc * (1.0 - aW);
    col = acc;
  }
  o = col;
}
`;

type Pt = { x: number; y: number; nx: number; ny: number };

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [1, 1, 1];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Transformada de distância euclidiana (Felzenszwalb) sobre `on` = pixels de origem. Devolve distância ao quadrado. */
function edt(on: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e12;
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = on[i] ? 0 : INF;
  const n = Math.max(w, h);
  const f = new Float32Array(n);
  const z = new Float32Array(n + 1);
  const v = new Int32Array(n);
  const pass = (len: number, get: (i: number) => number, set: (i: number, val: number) => void) => {
    for (let i = 0; i < len; i++) f[i] = get(i);
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = 0;
      for (;;) {
        const r = v[k];
        s = (f[q] + q * q - (f[r] + r * r)) / (2 * q - 2 * r);
        if (s <= z[k] && k > 0) k--;
        else break;
      }
      if (s <= z[k]) k = 0;
      else k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      const r = v[k];
      set(q, (q - r) * (q - r) + f[r]);
    }
  };
  for (let x = 0; x < w; x++) pass(h, (i) => out[i * w + x], (i, val) => (out[i * w + x] = val));
  for (let y = 0; y < h; y++) pass(w, (i) => out[y * w + i], (i, val) => (out[y * w + i] = val));
  return out;
}

type Field = { sdf: Float32Array; size: number; contour: Pt[]; box: number };

/** Máscara da imagem -> campo de distância assinado (px de textura, negativo dentro) + pontos do contorno. */
function buildField(img: HTMLImageElement, logoSize: number): Field {
  const T = Math.min(768, Math.max(256, Math.round(logoSize * 1.5 * Math.min(window.devicePixelRatio || 1, 2))));
  const cv = document.createElement("canvas");
  cv.width = cv.height = T;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  const R = Math.round((T * 2) / 3);
  const iw = img.naturalWidth || 400;
  const ih = img.naturalHeight || 400;
  const k = Math.min(R / iw, R / ih);
  const dw = Math.max(1, Math.round(iw * k));
  const dh = Math.max(1, Math.round(ih * k));
  const dx = Math.round((T - dw) / 2);
  const dy = Math.round((T - dh) / 2);
  ctx.drawImage(img, dx, dy, dw, dh);
  const data = ctx.getImageData(0, 0, T, T).data;
  let clear = 0;
  for (let y = dy; y < dy + dh; y++) for (let x = dx; x < dx + dw; x++) if (data[(y * T + x) * 4 + 3] < 10) clear++;
  const hasAlpha = clear / (dw * dh) > 0.01;
  const mask = new Uint8Array(T * T);
  if (hasAlpha) {
    for (let i = 0; i < T * T; i++) mask[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  } else {
    const corner = (x: number, y: number) => {
      const o = (y * T + x) * 4;
      return [data[o], data[o + 1], data[o + 2]];
    };
    const cs = [corner(dx + 1, dy + 1), corner(dx + dw - 2, dy + 1), corner(dx + 1, dy + dh - 2), corner(dx + dw - 2, dy + dh - 2)];
    const bg = [0, 1, 2].map((c) => cs.reduce((a, b) => a + b[c], 0) / 4);
    for (let y = dy; y < dy + dh; y++)
      for (let x = dx; x < dx + dw; x++) {
        const o = (y * T + x) * 4;
        const diff = Math.abs(data[o] - bg[0]) + Math.abs(data[o + 1] - bg[1]) + Math.abs(data[o + 2] - bg[2]);
        mask[y * T + x] = diff > 60 ? 1 : 0;
      }
  }
  const inv = new Uint8Array(T * T);
  for (let i = 0; i < T * T; i++) inv[i] = mask[i] ? 0 : 1;
  const dOut = edt(mask, T, T); // distância dos pixels de fora até o dentro
  const dIn = edt(inv, T, T); // distância dos pixels de dentro até o fora
  const sdf = new Float32Array(T * T);
  for (let i = 0; i < T * T; i++) sdf[i] = mask[i] ? -(Math.sqrt(dIn[i]) - 0.5) : Math.sqrt(dOut[i]) - 0.5;
  const box = logoSize * 1.5;
  const ts = box / T;
  const contour: Pt[] = [];
  for (let y = 1; y < T - 1; y += 1)
    for (let x = 1; x < T - 1; x += 1) {
      const i = y * T + x;
      if (!mask[i]) continue;
      if (mask[i - 1] && mask[i + 1] && mask[i - T] && mask[i + T]) continue;
      if ((x + y) % 3 !== 0) continue;
      const gx = sdf[i + 1] - sdf[i - 1];
      const gy = sdf[i + T] - sdf[i - T];
      const l = Math.hypot(gx, gy) || 1;
      contour.push({ x: (x + 0.5 - T / 2) * ts, y: (y + 0.5 - T / 2) * ts, nx: gx / l, ny: gy / l });
    }
  return { sdf, size: T, contour, box };
}

export function ElectricLogo({
  src,
  color = "#ecc7ff",
  glowColor = "#ad6dff",
  scale = 0.7,
  intensity = 1,
  glow = 1,
  thickness = 1.5,
  strands = 4,
  bend = 0.6,
  crackle = 1.5,
  arcs = 1,
  flicker = 0.6,
  fill = 0,
  speed = 2.5,
  interactive = true,
  cursorIntensity = 0.75,
  cursorRadius = 100,
  theme = "auto",
  onRender,
  className,
  style,
}: ElectricLogoProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ color, glowColor, scale, intensity, glow, thickness, strands, bend, crackle, arcs, flicker, fill, speed, interactive, cursorIntensity, cursorRadius, theme, onRender });
  const invalidate = useRef<() => void>(() => {});

  useEffect(() => {
    propsRef.current = { color, glowColor, scale, intensity, glow, thickness, strands, bend, crackle, arcs, flicker, fill, speed, interactive, cursorIntensity, cursorRadius, theme, onRender };
    invalidate.current();
  });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;

    let disposed = false;
    const mk = (type: number, srcText: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, srcText);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = mk(gl.VERTEX_SHADER, VERT);
    const fs = mk(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ["uRes", "uDpr", "uTime", "uSdf", "uCenter", "uBox", "uTexScale", "uCore", "uGlow", "uIntensity", "uGlowAmt", "uThick", "uStrands", "uBend", "uCrackle", "uFlicker", "uFill", "uLight", "uCursor", "uCursorR", "uClick", "uArcA", "uArcB"])
      U[n] = gl.getUniformLocation(prog, n);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0,
      h = 0,
      dpr = 1;
    let field: Field | null = null;
    let img: HTMLImageElement | null = null;
    let fieldFor = 0;
    let visible = true;
    let raf = 0;
    let last = 0;
    let time = Math.random() * 50;
    let dirty = true;
    let isDark = document.documentElement.classList.contains("dark");

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, charge: 0, inside: false, down: false };
    const click = { x: 0, y: 0, age: -1, power: 1 };
    const arcA = new Float32Array(MAX_ARCS * 4);
    const arcB = new Float32Array(MAX_ARCS * 4);
    const arcLife = new Float32Array(MAX_ARCS).fill(-1e9);
    const arcDur = new Float32Array(MAX_ARCS).fill(0.3);
    for (let i = 0; i < MAX_ARCS; i++) arcB[i * 4] = -1;

    const logoSize = () => propsRef.current.scale * Math.min(w, h);

    const uploadField = () => {
      if (!img || w === 0) return;
      const ls = Math.max(40, logoSize());
      try {
        field = buildField(img, ls);
      } catch {
        field = null;
        return;
      }
      fieldFor = ls;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, field.size, field.size, 0, gl.RED, gl.FLOAT, field.sdf);
      dirty = true;
    };

    const load = new Image();
    load.crossOrigin = "anonymous";
    load.onload = () => {
      if (disposed) return;
      img = load;
      uploadField();
    };
    load.src = src || DEFAULT_SVG;

    const spawnArc = (slot: number, from?: { x: number; y: number }, delay = 0) => {
      if (!field || field.contour.length < 8) return;
      const pts = field.contour;
      let a = pts[(Math.random() * pts.length) | 0];
      if (from) {
        let best = 1e18;
        for (let i = 0; i < pts.length; i += 2) {
          const dd = (pts[i].x - from.x) ** 2 + (pts[i].y - from.y) ** 2 + Math.random() * 400;
          if (dd < best) {
            best = dd;
            a = pts[i];
          }
        }
      }
      let b = a;
      const lmin = 26,
        lmax = 130;
      for (let t = 0; t < 14; t++) {
        const c = pts[(Math.random() * pts.length) | 0];
        const dd = Math.hypot(c.x - a.x, c.y - a.y);
        if (dd > lmin && dd < lmax) {
          b = c;
          break;
        }
      }
      if (b === a) return;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const nx = (b.x - a.x) / len,
        ny = (b.y - a.y) / len;
      const pdx = -ny,
        pdy = nx;
      const sgn = pdx * (a.nx + b.nx) + pdy * (a.ny + b.ny) >= 0 ? 1 : -1;
      const cx = w / 2,
        cy = h / 2;
      arcA.set([cx + a.x, cy + a.y, cx + b.x, cy + b.y], slot * 4);
      arcB[slot * 4 + 1] = Math.random() * 100;
      arcB[slot * 4 + 2] = sgn * len * (0.12 + Math.random() * 0.22);
      arcLife[slot] = -delay;
      arcDur[slot] = 0.16 + Math.random() * 0.26;
    };

    const resize = () => {
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      w = Math.max(1, Math.round(root.clientWidth));
      h = Math.max(1, Math.round(root.clientHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      dirty = true;
    };
    resize();

    let resizeTimer = 0;
    const ro = new ResizeObserver(() => {
      resize();
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (Math.abs(logoSize() - fieldFor) > 1.5) uploadField();
      }, 90);
    });
    ro.observe(root);

    const io = new IntersectionObserver((e) => {
      visible = e[e.length - 1].isIntersecting;
      if (visible) dirty = true;
    });
    io.observe(root);

    const mo = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
      dirty = true;
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const local = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      const sx = root.offsetWidth ? r.width / root.offsetWidth : 1;
      const sy = root.offsetHeight ? r.height / root.offsetHeight : 1;
      return { x: (e.clientX - r.left) / sx, y: (e.clientY - r.top) / sy };
    };
    const onMove = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const p = local(e);
      if (!pointer.inside) {
        pointer.x = p.x;
        pointer.y = p.y;
      }
      pointer.tx = p.x;
      pointer.ty = p.y;
      pointer.inside = true;
    };
    const onLeave = () => {
      if (!pointer.down) pointer.inside = false;
    };
    const onDown = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const p = local(e);
      pointer.down = true;
      pointer.tx = pointer.x = p.x;
      pointer.ty = pointer.y = p.y;
      pointer.inside = true;
      click.x = p.x;
      click.y = p.y;
      click.age = 0;
      click.power = 1;
      if (field) {
        const slots = [...Array(MAX_ARCS).keys()].sort((a, b) => arcLife[a] - arcLife[b]).slice(0, 5);
        slots.forEach((s, i) => spawnArc(s, { x: p.x - w / 2, y: p.y - h / 2 }, i * 0.12));
      }
    };
    const onUp = () => {
      pointer.down = false;
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);

    invalidate.current = () => {
      dirty = true;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const P = propsRef.current;
      const reduce = mqReduce.matches;
      if (!visible || !field || w === 0) return;
      if (reduce && !dirty) return;
      const tv = reduce ? 0 : (dt * P.speed) / 2.5;
      time += tv * 1.0;

      // ponteiro
      const k = 1 - Math.exp(-dt * 18);
      pointer.x += (pointer.tx - pointer.x) * k;
      pointer.y += (pointer.ty - pointer.y) * k;
      const target = P.interactive && pointer.inside ? 1 : 0;
      pointer.charge += (target - pointer.charge) * (1 - Math.exp(-dt * (target ? 9 : 5)));
      if (click.age >= 0) {
        click.age += tv;
        if (click.age > 2.6) click.age = -1;
      }

      // arcos
      if (!reduce) {
        for (let i = 0; i < MAX_ARCS; i++) {
          if (arcLife[i] > -1e8) {
            arcLife[i] += tv / arcDur[i];
            if (arcLife[i] > 1) arcLife[i] = -1e9;
          }
          arcB[i * 4] = arcLife[i] >= 0 && arcLife[i] <= 1 ? arcLife[i] : -1;
        }
        if (P.arcs > 0 && Math.random() < P.arcs * 1.3 * tv) {
          const free = arcLife.findIndex((l) => l <= -1e8);
          if (free >= 0) spawnArc(free);
        }
      } else {
        for (let i = 0; i < MAX_ARCS; i++) arcB[i * 4] = -1;
      }

      dirty = false;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const [cr, cg, cb] = hexToRgb(P.color);
      const [gr, gg, gb] = hexToRgb(P.glowColor);
      const light = P.theme === "light" || (P.theme === "auto" && !isDark);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uDpr, dpr);
      gl.uniform1f(U.uTime, time);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(U.uSdf, 0);
      gl.uniform2f(U.uCenter, w / 2, h / 2);
      gl.uniform1f(U.uBox, field.box);
      gl.uniform1f(U.uTexScale, field.box / field.size);
      gl.uniform3f(U.uCore, cr, cg, cb);
      gl.uniform3f(U.uGlow, gr, gg, gb);
      gl.uniform1f(U.uIntensity, P.intensity);
      gl.uniform1f(U.uGlowAmt, P.glow);
      gl.uniform1f(U.uThick, P.thickness);
      gl.uniform1f(U.uStrands, Math.min(MAX_STRANDS, Math.max(1, P.strands)));
      gl.uniform1f(U.uBend, P.bend);
      gl.uniform1f(U.uCrackle, P.crackle);
      gl.uniform1f(U.uFlicker, P.flicker);
      gl.uniform1f(U.uFill, P.fill);
      gl.uniform1f(U.uLight, light ? 1 : 0);
      gl.uniform3f(U.uCursor, pointer.x, pointer.y, pointer.charge * Math.min(1.5, P.cursorIntensity * 1.35));
      gl.uniform1f(U.uCursorR, Math.max(1, P.cursorRadius));
      gl.uniform4f(U.uClick, click.x, click.y, click.age, click.power);
      gl.uniform4fv(U.uArcA, arcA);
      gl.uniform4fv(U.uArcB, arcB);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      P.onRender?.(canvas);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      invalidate.current = () => {};
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [src]);

  return (
    <div ref={rootRef} className={className} style={{ position: "relative", overflow: "hidden", touchAction: "pan-y", ...style }}>
      <canvas ref={canvasRef} aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
