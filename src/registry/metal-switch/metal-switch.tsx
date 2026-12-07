"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

export type MetalSwitchProps = {
  /** Estado controlado. */
  checked?: boolean;
  /** Estado inicial quando não controlado. */
  defaultChecked?: boolean;
  /** Chamado ao trocar (clique, arrasto ou teclado). */
  onCheckedChange?: (checked: boolean) => void;
  /** Texto ao lado do interruptor. */
  label?: ReactNode;
  /** Linha de apoio, em tamanho menor, abaixo do texto. */
  description?: ReactNode;
  /** Altura do trilho em px; a largura acompanha. */
  size?: number;
  /** O quanto a gota estica (0 a 1,5). 0 vira um pino rígido. */
  goo?: number;
  /** Nome do campo: com ele o interruptor entra no envio de um <form>. */
  name?: string;
  /** Valor enviado quando ligado. */
  value?: string;
  disabled?: boolean;
  id?: string;
  /** Rótulo acessível quando não há `label` visível. */
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
};

/* ------------------------------------------------------------------ */
/* Shader: gota de metal líquido com reflexo de céu                    */
/* ------------------------------------------------------------------ */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;      // px css do canvas
uniform float uDpr;
uniform vec2 uT;        // centro da cauda
uniform vec2 uH;        // centro da frente
uniform vec2 uR;        // raio: x = cauda, y = frente
uniform float uTall;    // achatamento (>1 = mais alta e estreita)
uniform float uSwirl;   // redemoinho do reflexo, vem da velocidade
uniform float uPhase;
uniform vec3 uLight;
uniform vec2 uTilt;
uniform float uDark;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 3.7) + 0.15 * noise(p * 4.3 + 8.1); }

vec2 mid() { return 0.5 * (uT + uH); }
vec2 warp(vec2 p) { vec2 m = mid(); return m + (p - m) * vec2(uTall, 1.0 / uTall); }

// cápsula afilada entre cauda e frente; .y devolve o raio local
vec2 sdf(vec2 p) {
  vec2 q = warp(p);
  vec2 ab = uH - uT;
  float h = clamp(dot(q - uT, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
  float r = mix(uR.x, uR.y, h);
  return vec2(length(q - uT - ab * h) - r, r);
}

float sm(float t, float a, float b) { return smoothstep(a, b, t); }

// faixa vertical de céu espelhado: claro em cima, branco, fumaça escura, azul-marinho,
// e um fio quente na borda de baixo. Tudo em baixa frequência, sem manchas.
vec3 sky(vec3 n, vec3 R) {
  vec2 xy = n.xy;
  float a = uSwirl * 2.2 * (1.0 - 0.45 * clamp(length(xy), 0.0, 1.0));
  float s = sin(a), c = cos(a);
  xy = mat2(c, -s, s, c) * xy;
  xy += uTilt * vec2(0.3, 0.22);
  // domain warping de baixa frequência: quebra as faixas em massas de nuvem
  vec2 w = vec2(fbm(xy * 1.35 + vec2(1.7, 4.1)), fbm(xy * 1.35 + vec2(7.3, 2.9))) - 0.5;
  vec2 q = xy + w * 0.85;
  float b = q.y + 0.5 * q.x + 0.2 * (fbm(q * 1.5 + 3.0) - 0.5);
  b += uSwirl * 0.1 * sin(length(n.xy) * 9.0 - uPhase);
  b *= 1.15;
  // poucas massas: borda escura, céu branco/creme, fumaça escura, borda azul
  vec3 col = vec3(0.2, 0.17, 0.19);
  col = mix(col, vec3(0.68, 0.73, 0.8), sm(b, -1.4, -0.95));
  col = mix(col, vec3(1.0, 1.0, 1.0), sm(b, -0.95, -0.35));
  col = mix(col, vec3(0.985, 0.965, 0.935), sm(b, -0.35, -0.1));
  col = mix(col, vec3(0.38, 0.33, 0.31), sm(b, -0.05, 0.3));
  col = mix(col, vec3(0.1, 0.125, 0.18), sm(b, 0.15, 0.5));
  col = mix(col, vec3(0.43, 0.52, 0.59), sm(b, 0.72, 1.05));
  col = mix(col, vec3(0.27, 0.23, 0.22), sm(b, 1.05, 1.3));
  // fio quente fino, só no canto inferior esquerdo
  float corner = smoothstep(-0.1, -0.6, xy.x) * smoothstep(0.5, 0.82, xy.y);
  float warm = corner * (1.0 - smoothstep(0.9, 1.0, length(xy)));
  col = mix(col, vec3(0.92, 0.63, 0.3), warm * 0.85);
  return col;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 sd = sdf(p);
  float aa = 0.75;
  float a = 1.0 - smoothstep(-aa, aa, sd.x);
  // sombra suave
  float ds = sdf(p - vec2(0.0, 2.2)).x;
  float sh = (1.0 - smoothstep(-2.0, 4.0, ds)) * mix(0.16, 0.45, uDark);
  vec3 col = vec3(0.0);
  if (a > 0.0) {
    float e = 0.6;
    vec2 gx = vec2(e, 0.0), gy = vec2(0.0, e);
    vec2 g = vec2(sdf(p + gx).x - sdf(p - gx).x, sdf(p + gy).x - sdf(p - gy).x);
    g = vec2(g.x * uTall, g.y / uTall);
    float gl = length(g);
    vec2 dir = gl > 1e-4 ? g / gl : vec2(0.0);
    float rho = clamp(1.0 + sd.x / sd.y, 0.0, 1.0);
    float rr = pow(rho, 1.15);
    vec3 n = vec3(dir * rr, sqrt(max(1.0 - rr * rr, 0.0)));
    // elipsoide ao redor do eixo: a gota esticada fica abaulada, não um cilindro
    vec2 ab = uH - uT;
    float len = length(ab);
    vec2 ax = len > 1e-3 ? ab / len : vec2(1.0, 0.0);
    vec2 pr = vec2(-ax.y, ax.x);
    float rm = 0.5 * (uR.x + uR.y);
    float ea = 0.5 * len + rm;
    vec2 v = warp(p) - mid();
    float ex = dot(v, ax) / ea;
    float ey = dot(v, pr) / rm;
    float ez = sqrt(max(1.0 - ex * ex - ey * ey, 0.0));
    vec3 ne = normalize(vec3(ex / ea, ey / rm, ez / rm) + vec3(0.0, 0.0, 1e-4));
    vec3 nE = vec3(ax * ne.x + pr * ne.y, ne.z);
    float er = clamp(length(vec2(ex, ey)), 0.0, 1.0);
    nE = normalize(vec3(nE.xy * (0.55 + 0.45 * er) * 1.0, nE.z));
    n = normalize(mix(n, nE, 0.75));
    vec3 R = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
    R.y = -R.y; // y da tela cresce para baixo
    col = sky(n, R);
    // borda escurecida
    // brilho que segue o ponteiro
    vec3 L = normalize(uLight);
    float sp = pow(max(dot(normalize(R), L), 0.0), 70.0);
    col += vec3(1.0) * sp * 0.55 + vec3(0.9, 0.95, 1.0) * pow(max(dot(normalize(R), L), 0.0), 9.0) * 0.12;
    col = clamp(col, 0.0, 1.0);
  }
  float alpha = a + sh * (1.0 - a);
  gl_FragColor = vec4(col * a, alpha);
}
`;

/* ------------------------------------------------------------------ */
/* Simulação: a frente dispara, a cauda vem atrás, bate na parede      */
/* ------------------------------------------------------------------ */

type Sim = {
  h: number; hv: number; // frente
  t: number; tv: number; // cauda
  q: number; qv: number; // achatamento (oscilador)
  swirl: number;
  lx: number; ly: number; lvx: number; lvy: number; // luz (posição suavizada)
  tx: number; ty: number; // inclinação do reflexo
  phase: number;
  rp: number; // ondulação que se espalha quando a gota assenta
};

function makeSim(x: number): Sim {
  return { h: x, hv: 0, t: x, tv: 0, q: 0, qv: 0, swirl: 0, lx: -1.4, ly: 1.4, lvx: 0, lvy: 0, tx: 0, ty: 0, phase: 0, rp: 0 };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Params = { xL: number; xR: number; goo: number; target: number; dragging: boolean; light: [number, number]; tilt: [number, number] };

function step(s: Sim, dt: number, p: Params) {
  const n = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / n;
  const goo = clamp(p.goo, 0, 1.5);
  const kh = p.dragging ? 1500 : 720;
  const zh = p.dragging ? 0.95 : 0.62;
  const kt = p.dragging ? 520 : 720 * (1 - 0.62 * Math.min(goo, 1.2) / 1.2);
  const zt = p.dragging ? 0.8 : 0.5 + 0.2 * (1 - Math.min(goo, 1));
  for (let i = 0; i < n; i++) {
    const ah = kh * (p.target - s.h) - 2 * zh * Math.sqrt(kh) * s.hv;
    s.hv += ah * h;
    s.h += s.hv * h;
    let hit = 0;
    if (s.h > p.xR) { hit = Math.abs(s.hv); s.h = p.xR; s.hv = 0; }
    else if (s.h < p.xL) { hit = Math.abs(s.hv); s.h = p.xL; s.hv = 0; }
    const at = kt * (s.h - s.t) - 2 * zt * Math.sqrt(kt) * s.tv;
    s.tv += at * h;
    s.t += s.tv * h;
    let hitT = 0;
    if (s.t > p.xR) { hitT = Math.abs(s.tv); s.t = p.xR; s.tv *= -0.15; }
    else if (s.t < p.xL) { hitT = Math.abs(s.tv); s.t = p.xL; s.tv *= -0.15; }
    if (hit > 80) s.rp = Math.max(s.rp, Math.min(1, hit / 320));
    // achatamento: golpe quando a frente (ou a cauda) bate na parede
    s.qv += (hit * 0.009 + hitT * 0.004) * Math.min(goo, 1.4) * (p.dragging ? 0.4 : 1);
    const kq = 520, cq = 2 * 0.16 * Math.sqrt(kq);
    s.qv += (-kq * s.q - cq * s.qv) * h;
    s.q += s.qv * h;
    // luz e inclinação seguem o ponteiro com mola
    const kl = 170, cl = 2 * 0.85 * Math.sqrt(kl);
    s.lvx += (kl * (p.light[0] - s.lx) - cl * s.lvx) * h; s.lx += s.lvx * h;
    s.lvy += (kl * (p.light[1] - s.ly) - cl * s.lvy) * h; s.ly += s.lvy * h;
    s.tx += (p.tilt[0] - s.tx) * Math.min(1, h * 8);
    s.ty += (p.tilt[1] - s.ty) * Math.min(1, h * 8);
    s.rp *= Math.exp(-h * 5.5);
    const sp = Math.abs(s.hv) + Math.abs(s.tv) * 0.5 + s.rp * 240;
    s.swirl += ((Math.min(sp / 260, 1.4)) - s.swirl) * Math.min(1, h * 14);
    s.phase += sp * h * 0.09;
  }
}

function settled(s: Sim, p: Params) {
  return (
    Math.abs(s.h - p.target) < 0.02 && Math.abs(s.t - p.target) < 0.02 && Math.abs(s.hv) < 0.1 && Math.abs(s.tv) < 0.1 &&
    Math.abs(s.q) < 0.002 && s.rp < 0.01 && Math.abs(s.qv) < 0.02 && s.swirl < 0.005 &&
    Math.abs(s.lx - p.light[0]) < 0.003 && Math.abs(s.ly - p.light[1]) < 0.003 && Math.abs(s.lvx) + Math.abs(s.lvy) < 0.01 &&
    Math.abs(s.tx - p.tilt[0]) < 0.003 && Math.abs(s.ty - p.tilt[1]) < 0.003
  );
}

/* ------------------------------------------------------------------ */

const STYLE = `
.reluz-ms { display: inline-flex; align-items: center; gap: 14px; font: inherit; color: light-dark(#0b0b0c, #f5f5f7); cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.reluz-ms[data-disabled="true"] { cursor: default; }
.reluz-ms-track {
  position: relative; flex: none; width: var(--ms-w); height: var(--ms-h); border: 0; padding: 0; border-radius: 999px;
  background: light-dark(#e4e5e9, #1d1d21);
  box-shadow: inset 0 2px 5px light-dark(#0000001f, #000000b0), inset 0 -1px 0 light-dark(#ffffff, #ffffff12), 0 1px 0 light-dark(#ffffff, #ffffff08);
  cursor: inherit; outline: none; touch-action: none; transition: background 0.45s ease;
}
.reluz-ms-track[aria-checked="true"] { background: light-dark(#141416, #3a3b41); }
.reluz-ms-track:focus-visible { box-shadow: 0 0 0 3px light-dark(#0b0b0c40, #ffffff55); }
.reluz-ms-track:disabled { opacity: 0.5; }
.reluz-ms-marks { position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; padding: 0 calc(var(--ms-h) * 0.36); pointer-events: none; }
.reluz-ms-marks i { width: 2px; height: calc(var(--ms-h) * 0.3); border-radius: 2px; background: light-dark(#ffffffcc, #ffffff99); transition: opacity 0.3s ease; }
.reluz-ms-marks b { width: calc(var(--ms-h) * 0.26); height: calc(var(--ms-h) * 0.26); border: 1.6px solid light-dark(#0000004d, #ffffff40); border-radius: 50%; transition: opacity 0.3s ease; }
.reluz-ms-track[aria-checked="false"] .reluz-ms-marks i, .reluz-ms-track[aria-checked="true"] .reluz-ms-marks b { opacity: 0; }
.reluz-ms-canvas { position: absolute; left: calc(var(--ms-pad) * -1); top: calc(var(--ms-pad) * -1); width: calc(100% + var(--ms-pad) * 2); height: calc(100% + var(--ms-pad) * 2); pointer-events: none; }
.reluz-ms-pin { position: absolute; top: 4px; left: 4px; width: calc(var(--ms-h) - 8px); height: calc(var(--ms-h) - 8px); border-radius: 50%; display: none;
  background: conic-gradient(from 210deg, #f4f5f7, #9aa0a8 18%, #fdfdfd 30%, #6b7078 44%, #e9ebee 58%, #8d939b 72%, #ffffff 86%, #f4f5f7); box-shadow: 0 2px 6px #0000004d; transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
.reluz-ms-track[aria-checked="true"] .reluz-ms-pin { transform: translateX(calc(var(--ms-w) - var(--ms-h))); }
.reluz-ms[data-metal="css"] .reluz-ms-pin { display: block; }
.reluz-ms[data-metal="css"] .reluz-ms-canvas { display: none; }
.reluz-ms-label { display: grid; line-height: 1.25; }
.reluz-ms-label small { color: light-dark(#6b6c72, #9a9aa2); font-size: 0.86em; }
@media (prefers-reduced-motion: reduce) { .reluz-ms-track, .reluz-ms-marks i, .reluz-ms-marks b, .reluz-ms-pin { transition-duration: 0.01ms; } }
`;

type GL = {
  gl: WebGLRenderingContext;
  prog: WebGLProgram;
  buf: WebGLBuffer;
  vs: WebGLShader;
  fs: WebGLShader;
  u: Record<string, WebGLUniformLocation | null>;
};

export function MetalSwitch({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  size = 34,
  goo = 1,
  name,
  value = "on",
  disabled = false,
  id,
  "aria-label": ariaLabel,
  className,
  style,
}: MetalSwitchProps) {
  const autoId = useId();
  const btnId = id ?? autoId;
  const controlled = checkedProp !== undefined;
  const [inner, setInner] = useState(defaultChecked);
  const checked = controlled ? !!checkedProp : inner;
  const [metal, setMetal] = useState<"css" | "gl">("css");

  const h = Math.max(16, Math.round(size));
  const w = Math.round(h * 1.853);
  const pad = Math.max(10, Math.round(h * 0.41));
  const gap = h * 0.105;
  const r0 = h / 2 - gap;
  const xL = pad + gap + r0;
  const xR = pad + w - gap - r0;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trackRef = useRef<HTMLButtonElement>(null);
  const kick = useRef<() => void>(() => {});
  const live = useRef({ checked, goo, disabled, onCheckedChange });
  const drag = useRef({ active: false, moved: false, startX: 0, startPos: 0, pos: 0, lastX: 0, lastT: 0, vx: 0, suppress: false });
  const bump = useRef(0);
  const hover = useRef<{ light: [number, number]; tilt: [number, number] }>({ light: [-1.4, 1.4], tilt: [0, 0] });

  useEffect(() => {
    live.current = { checked, goo, disabled, onCheckedChange };
    kick.current();
  });

  const commit = useCallback(
    (next: boolean) => {
      if (next === live.current.checked) return;
      if (!controlled) setInner(next);
      live.current.onCheckedChange?.(next);
    },
    [controlled],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = w + pad * 2;
    const ch = h + pad * 2;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);

    let ctx: GL | null = null;
    try {
      const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }) as WebGLRenderingContext | null;
      if (gl) {
        const mk = (type: number, src: string) => {
          const s = gl.createShader(type)!;
          gl.shaderSource(s, src);
          gl.compileShader(s);
          return s;
        };
        const vs = mk(gl.VERTEX_SHADER, VERT);
        const fs = mk(gl.FRAGMENT_SHADER, FRAG);
        const prog = gl.createProgram()!;
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          const buf = gl.createBuffer()!;
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          gl.useProgram(prog);
          const loc = gl.getAttribLocation(prog, "aPos");
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          const u: GL["u"] = {};
          for (const k of ["uRes", "uDpr", "uT", "uH", "uR", "uTall", "uSwirl", "uPhase", "uLight", "uTilt", "uDark"]) u[k] = gl.getUniformLocation(prog, k);
          ctx = { gl, prog, buf, vs, fs, u };
        } else {
          gl.deleteProgram(prog);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
        }
      }
    } catch {
      ctx = null;
    }
    if (!ctx) return; // fica o pino em CSS
    const g = ctx;

    const sim = makeSim(live.current.checked ? xR : xL);
    const cy = pad + h / 2;
    let raf = 0;
    let last = 0;
    let visible = true;
    let dark = 0;

    const draw = () => {
      const { gl, u } = g;
      const stretch = Math.abs(sim.h - sim.t);
      const thin = 1 - 0.2 * clamp(stretch / (w * 0.42), 0, 1) * Math.min(live.current.goo, 1.2);
      const tall = 1 + 0.55 * sim.q;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uRes, cw, ch);
      gl.uniform1f(u.uDpr, canvas.width / cw);
      gl.uniform2f(u.uT, sim.t, cy);
      gl.uniform2f(u.uH, sim.h, cy);
      const sk = clamp(stretch / 5, 0, 1);
      gl.uniform2f(u.uR, r0 * thin * (1 - 0.06 * sk), r0 * thin * (1 + 0.02 * sk));
      gl.uniform1f(u.uTall, tall);
      gl.uniform1f(u.uSwirl, sim.swirl);
      gl.uniform1f(u.uPhase, sim.phase);
      gl.uniform3f(u.uLight, sim.lx, sim.ly, 0.55);
      gl.uniform2f(u.uTilt, sim.tx, sim.ty);
      gl.uniform1f(u.uDark, dark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const params = (): Params => {
      const d = drag.current;
      const target = d.active && d.moved ? d.pos : live.current.checked ? xR : xL;
      return { xL, xR, goo: live.current.goo, target, dragging: d.active && d.moved, light: hover.current.light, tilt: hover.current.tilt };
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.033, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      const p = params();
      if (bump.current) { sim.rp = Math.max(sim.rp, bump.current); bump.current = 0; }
      if (reduce) {
        sim.h = sim.t = p.target;
        sim.hv = sim.tv = sim.q = sim.qv = sim.swirl = sim.rp = 0;
        sim.lx = p.light[0]; sim.ly = p.light[1]; sim.tx = p.tilt[0]; sim.ty = p.tilt[1];
      } else step(sim, dt, p);
      draw();
      if (!reduce && !settled(sim, p) && visible) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const start = () => {
      dark = getComputedStyle(canvas).colorScheme.includes("dark") ? 1 : 0;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    kick.current = start;

    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    // primeiro quadro síncrono e só então esconde o pino em CSS
    dark = getComputedStyle(canvas).colorScheme.includes("dark") ? 1 : 0;
    draw();
    setMetal("gl");

    const onLost = (e: Event) => {
      e.preventDefault();
      setMetal("css");
    };
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      kick.current = () => {};
      cancelAnimationFrame(raf);
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      const { gl, prog, buf, vs, fs } = g;
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setMetal("css");
    };
  }, [h, w, pad, r0, xL, xR]);

  /* ---------------------------- ponteiro ---------------------------- */

  const localX = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    const scale = r.width / w;
    return pad + (clientX - r.left) / (scale || 1);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    const d = drag.current;
    const cur = live.current.checked ? xR : xL;
    d.active = true;
    d.moved = false;
    d.suppress = false;
    d.startX = localX(e.clientX);
    d.startPos = cur;
    d.pos = cur;
    d.lastX = e.clientX;
    d.lastT = performance.now();
    d.vx = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (d.active) {
      const x = localX(e.clientX);
      if (!d.moved && Math.abs(x - d.startX) > 3) d.moved = true;
      if (d.moved) {
        d.pos = clamp(d.startPos + (x - d.startX), xL, xR);
        const now = performance.now();
        const dt = now - d.lastT;
        if (dt > 0) d.vx = d.vx * 0.6 + ((e.clientX - d.lastX) / dt) * 0.4;
        d.lastX = e.clientX;
        d.lastT = now;
      }
    }
    // luz e inclinação do reflexo
    const t = trackRef.current;
    if (t && !disabled) {
      const r = t.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cyy = r.top + r.height / 2;
      // 70 e 40 são px de layout; o rect encolhe dentro de um ancestral com transform
      const k = t.offsetWidth ? r.width / t.offsetWidth : 1;
      const nx = clamp((e.clientX - cx) / (70 * k), -1.2, 1.2);
      const ny = clamp((e.clientY - cyy) / (40 * k), -1.2, 1.2);
      hover.current.light = [nx * 0.9, -ny * 0.9 + 0.1];
      hover.current.tilt = [nx * 0.5, ny * 0.5];
    }
    kick.current();
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d.moved) {
      d.suppress = true;
      const mid = (xL + xR) / 2;
      const flick = Math.abs(d.vx) > 0.5;
      const next = flick ? d.vx > 0 : d.pos > mid;
      if (next !== live.current.checked) bump.current = 0.85;
      commit(next);
    }
    d.moved = false;
    kick.current();
  };

  const onPointerLeave = () => {
    hover.current.light = [-1.4, 1.4];
    hover.current.tilt = [0, 0];
    kick.current();
  };

  const onClick = () => {
    if (disabled) return;
    if (drag.current.suppress) {
      drag.current.suppress = false;
      return;
    }
    commit(!live.current.checked);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "ArrowRight") { e.preventDefault(); commit(true); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); commit(false); }
  };

  return (
    <label
      className={`reluz-ms${className ? ` ${className}` : ""}`}
      data-metal={metal}
      data-disabled={disabled}
      htmlFor={btnId}
      style={style}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <style>{STYLE}</style>
      <button
        ref={trackRef}
        id={btnId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label ? undefined : ariaLabel}
        disabled={disabled}
        className="reluz-ms-track"
        style={{ "--ms-w": `${w}px`, "--ms-h": `${h}px`, "--ms-pad": `${pad}px` } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <span className="reluz-ms-marks" aria-hidden="true">
          <i />
          <b />
        </span>
        <span className="reluz-ms-pin" aria-hidden="true" />
        <canvas ref={canvasRef} className="reluz-ms-canvas" aria-hidden="true" />
      </button>
      {name && checked ? <input type="hidden" name={name} value={value} /> : null}
      {label || description ? (
        <span className="reluz-ms-label">
          {label}
          {description ? <small>{description}</small> : null}
        </span>
      ) : null}
    </label>
  );
}
