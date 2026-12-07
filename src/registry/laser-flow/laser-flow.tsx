"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";

export type LaserFlowProps = {
  /** Elemento onde o feixe pousa. A luz se espalha pela borda superior dele e transborda pelos cantos. */
  surfaceRef?: RefObject<HTMLElement | null>;
  /** Posição horizontal do feixe, de 0 (esquerda) a 1 (direita). */
  beamPosition?: number;
  /** Onde o feixe pousa quando não há `surfaceRef`, de 0 (topo) a 1 (embaixo). */
  surfaceLevel?: number;
  /** Cor da luz. Os outros tons derivam dela. */
  color?: string;
  /** Brilho geral. */
  intensity?: number;
  /** Espessura do feixe e do halo dele. */
  beamWidth?: number;
  /** Tamanho do respingo onde o feixe encontra a superfície. */
  flare?: number;
  /** Quanto a luz viaja ao longo da superfície. */
  spread?: number;
  /** Quanta luz transborda pelos cantos. */
  spill?: number;
  /** Fumaça iluminada pelo feixe. 0 desliga. */
  fog?: number;
  /** Poeira cintilante que flui com a luz. */
  dust?: number;
  /** Brilho das linhas finas que correm pelo respingo. */
  streaks?: number;
  /** Intensidade da textura de pontos no brilho. */
  dots?: number;
  /** Quanto o respingo respira com o tempo. */
  pulse?: number;
  /** Velocidade da animação. 0 mantém a luz parada. */
  speed?: number;
  /** Muda o formato da fumaça. */
  seed?: number;
  /** A luz, a fumaça e a poeira acendem perto do cursor. */
  mouseInteraction?: boolean;
  /** Imagem revelada pela luz ao redor do cursor. */
  revealImage?: string;
  /** Raio da revelação, em pixels. */
  revealRadius?: number;
  /** Intensidade da imagem revelada. 0 esconde. */
  revealOpacity?: number;
  /** O feixe cai e a luz corre pela superfície ao montar. */
  intro?: boolean;
  /** `light` para fundos de página claros. */
  theme?: "dark" | "light";
  /** Congela a animação. */
  paused?: boolean;
  /** Limite de densidade de pixels (até 2). Padrão: o do aparelho. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uSize;
uniform float uDpr;
uniform float uBx;
uniform vec3 uSurf;
uniform float uRad;
uniform vec3 uCol;
uniform float uInt, uBw, uFlare, uSpread, uSpill, uFog, uDust, uStreak, uDots, uPulse, uTime, uSeed;
uniform float uBeamT, uSplashT, uLandT;
uniform vec3 uMouse;
uniform float uLight;
uniform sampler2D uImg;
uniform vec4 uRev;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; }
  return v;
}

// s: distância ao longo da superfície desde o ponto de impacto (negativa à esquerda);
// d: distância até a superfície; sp: 1 depois que a luz passa do canto.
void surf(vec2 p, out float s, out float d, out float sp) {
  float L = uSurf.x, T = uSurf.y, R = uSurf.z, r = uRad;
  sp = 0.0;
  if (p.x > R - r) {
    vec2 q = p - vec2(R - r, T + r);
    float base = (R - r) - uBx;
    if (q.y < 0.0) {
      d = length(q) - r;
      float th = atan(q.x, -q.y);
      s = base + r * th;
      sp = smoothstep(0.0, 1.0, th / 1.5708);
    } else {
      d = p.x - R;
      if (d > 0.0) d = max(d - q.y * 0.28, 0.0);
      s = base + r * 1.5708 + q.y;
      sp = 1.0;
    }
  } else if (p.x < L + r) {
    vec2 q = p - vec2(L + r, T + r);
    float base = uBx - (L + r);
    if (q.y < 0.0) {
      d = length(q) - r;
      float th = atan(-q.x, -q.y);
      s = -(base + r * th);
      sp = smoothstep(0.0, 1.0, th / 1.5708);
    } else {
      d = L - p.x;
      if (d > 0.0) d = max(d - q.y * 0.28, 0.0);
      s = -(base + r * 1.5708 + q.y);
      sp = 1.0;
    }
  } else {
    d = T - p.y;
    s = p.x - uBx;
  }
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float s, d, sp;
  surf(p, s, d, sp);
  float a = abs(s);
  float dd = max(d, 0.0);
  float live = step(0.0, d);

  float bt = uBeamT, st = uSplashT;
  float T = uSurf.y;
  float u = p.x - uBx;
  float v = T - p.y;

  // respingo na superfície
  float Lref = 170.0 * uSpread;
  float Lloc = Lref * st + 1.0;
  float spillF = mix(1.0, min(uSpill, 2.0) * 1.5, sp);
  float edge = s > 0.0 ? (uSurf.z - uBx) : (uBx - uSurf.x);
  float past = max(a - edge, 0.0);
  float gl = exp(-pow(a / (Lloc * 2.3), 1.4)) * spillF * exp(-pow(past / (30.0 + 130.0 * min(uSpill, 2.0)), 6.0));
  float h = mix(uFlare * (20.0 + 30.0 * exp(-a / (0.4 * Lref))), uFlare * 17.0, sp) * (0.35 + 0.65 * st);
  float glow = gl * exp(-dd / h);
  float bloom = gl * exp(-dd / (h * 3.0)) * 0.05;
  float r0 = length(vec2(u, dd));
  float hot = (exp(-r0 / (uFlare * 22.0)) * 4.5 + exp(-r0 / (uFlare * 70.0)) * 0.8 + exp(-abs(u) / (uFlare * 55.0)) * exp(-dd / (uFlare * 8.0)) * 3.0) * smoothstep(0.0, 0.5, st + bt * 0.3);
  float pf = 1.0 + 0.14 * uPulse * sin(uTime * 1.7 + noise(vec2(a * 0.01, uTime * 0.2)) * 6.0);
  float reach = exp(-pow(abs(u) / (uSize.x * 0.42), 2.0));
  float surfL = (glow * 2.5 + bloom + hot * 0.9) * pf * reach * live;

  // feixe
  float front = mix(0.0, T, bt) + 4.0;
  float taper = clamp((front - p.y) / (0.28 * T + 60.0), 0.0, 1.0);
  float bw = uBw * 2.7 * (0.4 + 0.6 * pow(taper, 0.7)) * mix(0.4, 1.0, uLandT);
  float core = exp(-(u * u) / (bw * bw));
  float halo = exp(-abs(u) / (uBw * 16.0));
  float halo2 = exp(-abs(u) / (uBw * 40.0)) * 0.05;
  float near = 0.6 + 0.4 * pow(clamp(1.0 - v / max(T, 1.0), 0.0, 1.0), 1.4);
  float tex = 0.86 + 0.28 * noise(vec2(u * 0.6, v * 0.03 - uTime * 3.0));
  float beamOn = step(0.0, v) * live * step(p.y, front);
  float landed = uLandT;
  float beamL = (core * 3.9 * tex + (halo * 0.6 + halo2) * landed) * pow(taper, 0.6) * near * beamOn;
  float headD = length(vec2(u, p.y - (front - 4.0)));
  beamL += (1.0 - landed) * (exp(-headD / 9.0) * 6.0 + exp(-headD / 30.0) * 1.0) * step(0.0, v);

  float local = clamp(beamL * 0.5 + glow + bloom + hot * 0.3, 0.0, 1.5);

  // cursor
  vec2 dm = p - uMouse.xy;
  float mb = uMouse.z * exp(-dot(dm, dm) / (170.0 * 170.0));

  // fumaça
  vec2 fp = p * 0.0045 + vec2(uSeed * 7.3, uSeed * 3.1);
  vec2 wv = vec2(fbm(fp * 1.3 + vec2(0.0, uTime * 0.03)), fbm(fp * 1.3 + vec2(5.2, 1.3 - uTime * 0.02)));
  float fn = fbm(fp * vec2(1.0, 0.85) + (wv - 0.5) * 1.6 + vec2(0.0, -uTime * 0.045));
  float fd = smoothstep(0.42, 0.8, fn);
  float up = smoothstep(0.0, 0.12 * T + 10.0, v) * step(0.0, v);
  float fogLit = exp(-abs(u) / 150.0) * up * (0.35 + 0.65 * smoothstep(T, 0.0, v * 1.0)) + local * 0.3;
  float fogL = fd * uFog * 8.0 * fogLit * (1.0 + 2.4 * mb) * live * smoothstep(0.0, 0.6, bt + st);

  // poeira
  float dustL = 0.0;
  for (int k = 0; k < 2; k++) {
    float cs = k == 0 ? 17.0 : 29.0;
    vec2 g = p / cs + vec2(float(k) * 3.7, 0.0);
    g.y -= uTime * (k == 0 ? 0.55 : 0.32);
    g.x += sin(uTime * 0.3 + float(k)) * 0.15;
    vec2 id = floor(g), f = fract(g);
    vec3 hh = vec3(hash(id + 3.1), hash(id + 9.7), hash(id + 21.3));
    float dist = length((f - (hh.xy * 0.7 + 0.15)) * cs);
    float tw = 0.35 + 0.65 * sin(uTime * (1.0 + 3.0 * hh.x) + hh.y * 40.0) * sin(uTime * 0.7 + hh.z * 30.0);
    float sparkle = smoothstep(1.5, 0.0, dist) * step(0.45, hh.z) * max(tw, 0.0);
    dustL += sparkle * (k == 0 ? 1.0 : 0.7);
  }
  dustL *= uDust * 0.4 * smoothstep(0.1, 0.9, local * 1.4 + mb * 0.6) * (1.0 + 3.0 * mb) * live;

  // linhas finas correndo da base do feixe para as bordas
  float psi = s * dd;
  float DEL = 520.0;
  float nz = (noise(vec2(a * 0.012, dd * 0.02 + uSeed)) - 0.5) * DEL * 0.7;
  float kk = (psi + nz) / DEL;
  float n = floor(kk + 0.5);
  float ld = abs(psi + nz - n * DEL) / max(length(vec2(s, dd)), 1.0);
  float line = smoothstep(0.95, 0.0, ld);
  float gate = step(0.4, hash(vec2(n, uSeed + 4.0)));
  float chi = (s * s - dd * dd) * 0.5;
  float flow = smoothstep(0.25, 0.85, noise(vec2(n * 1.7, chi * 0.0028 - uTime * 0.9)));
  float fadeD = smoothstep(2.0, 12.0, dd) * exp(-dd / 48.0);
  float fadeS = exp(-a / (Lloc * 0.8)) * exp(-abs(n) * 0.15);
  float streakL = line * gate * (0.35 + 0.65 * flow) * fadeD * fadeS * uStreak * 3.0 * live * step(0.5, abs(n)) * st;

  float tot = (surfL + beamL) * uInt * 0.62;
  tot *= 1.0 + 0.35 * mb;
  // textura de pontos
  vec2 cp = fract(p / 3.0) - 0.5;
  float dm2 = smoothstep(0.55, 0.3, length(cp));
  tot *= 1.0 + uDots * 0.1 * (dm2 - 0.5) * smoothstep(0.03, 0.4, tot);

  vec3 boost = uCol / max(max(uCol.r, uCol.g), max(uCol.b, 0.001));
  boost = pow(boost, vec3(1.05));
  vec3 whiteish = mix(boost, vec3(1.0), 0.3);
  float extra = (fogL + dustL + streakL) * uInt * 0.7;
  vec3 e = pow(tot, 1.55) * boost * 2.4 + (fogL * 0.8 * mix(boost, vec3(1.0), 0.12) + (dustL + streakL) * whiteish) * uInt * 0.75;

  // imagem revelada
  vec3 rev = vec3(0.0);
  float rm = 0.0;
  if (uRev.x > 0.5) {
    vec2 uv = p / uSize;
    float ca = uSize.x / uSize.y;
    vec2 q = uv - 0.5;
    if (ca > uRev.w) q.y *= uRev.w / ca; else q.x *= ca / uRev.w;
    vec2 iuv = q + 0.5;
    rm = smoothstep(uRev.y, uRev.y * 0.2, length(dm)) * uRev.z * uMouse.z;
    if (iuv.x >= 0.0 && iuv.x <= 1.0 && iuv.y >= 0.0 && iuv.y <= 1.0) rev = texture2D(uImg, vec2(iuv.x, 1.0 - iuv.y)).rgb;
  }

  float dith = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  if (uLight < 0.5) {
    vec3 rgb = 1.0 - exp(-e);
    rgb = mix(rgb, vec3(1.0), smoothstep(1.3, 4.2, tot) * 0.95);
    rgb = mix(rgb, rev, rm * 0.9) * mix(1.0, 1.0, rm) + dith * 0.0;
    rgb += rev * rm * 0.0;
    rgb += dith;
    float al = max(rgb.r, max(rgb.g, rgb.b));
    gl_FragColor = vec4(rgb, al);
  } else {
    float lum = max(e.r, max(e.g, e.b));
    float al = 0.62 * (1.0 - exp(-lum * 0.55));
    float wh = smoothstep(2.6, 6.0, tot);
    vec3 tint = mix(mix(uCol, vec3(0.62, 0.5, 1.0), 0.25), vec3(1.0), wh);
    tint = mix(tint, vec3(1.0), clamp(extra * 0.6, 0.0, 0.7));
    vec3 col = tint;
    al = mix(al, 1.0, rm);
    col = mix(col, rev, rm);
    gl_FragColor = vec4(col * al + dith, al);
  }
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0.22, 0.28, 1];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function LaserFlow({
  surfaceRef,
  beamPosition = 0.6,
  surfaceLevel = 1,
  color = "#3847ff",
  intensity = 1.8,
  beamWidth = 1.5,
  flare = 1.5,
  spread = 1.5,
  spill = 1,
  fog = 0.2,
  dust = 1.6,
  streaks = 1.5,
  dots = 1,
  pulse = 1.5,
  speed = 1.5,
  seed = 3,
  mouseInteraction = true,
  revealImage,
  revealRadius = 220,
  revealOpacity = 0.6,
  intro = true,
  theme = "dark",
  paused = false,
  dpr,
  className,
  style,
  children,
}: LaserFlowProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Props vivem num ref: mudar um valor não recria o contexto WebGL.
  const props = useRef({
    surfaceRef, beamPosition, surfaceLevel, color, intensity, beamWidth, flare, spread, spill, fog, dust, streaks,
    dots, pulse, speed, seed, mouseInteraction, revealOpacity, revealRadius, theme, paused,
  });
  const redraw = useRef<() => void>(() => {});
  const introRef = useRef(intro);
  const setImage = useRef<(src?: string) => void>(() => {});

  useEffect(() => {
    props.current = {
      surfaceRef, beamPosition, surfaceLevel, color, intensity, beamWidth, flare, spread, spill, fog, dust, streaks,
      dots, pulse, speed, seed, mouseInteraction, revealOpacity, revealRadius, theme, paused,
    };
    redraw.current();
  });

  useEffect(() => {
    introRef.current = intro;
  }, [intro]);

  useEffect(() => {
    setImage.current(revealImage);
  }, [revealImage]);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true, alpha: true });
    // Sem WebGL (ou shader falhou): fica só o fundo do wrapper.
    if (!gl || gl.isContextLost()) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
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

    const names = [
      "uSize", "uDpr", "uBx", "uSurf", "uRad", "uCol", "uInt", "uBw", "uFlare", "uSpread", "uSpill", "uFog", "uDust",
      "uStreak", "uDots", "uPulse", "uTime", "uSeed", "uBeamT", "uSplashT", "uLandT", "uMouse", "uLight", "uImg", "uRev",
    ] as const;
    const U = {} as Record<(typeof names)[number], WebGLUniformLocation | null>;
    for (const n of names) U[n] = gl.getUniformLocation(prog, n);

    // textura da imagem revelada
    const tex = gl.createTexture();
    let imgOn = false;
    let imgAspect = 1;
    let imgToken = 0;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uImg, 0);

    setImage.current = (src) => {
      const token = ++imgToken;
      if (!src) {
        imgOn = false;
        redraw.current();
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (token !== imgToken || gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        imgOn = true;
        redraw.current();
      };
      img.src = src;
    };
    setImage.current(revealImage);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let ratio = 1;
    let width = 1;
    let height = 1;
    let time = 0; // relógio da animação, escalado pela velocidade
    let clock = 0; // relógio real desde a montagem (introdução)
    let last = performance.now();
    let raf = 0;
    let visible = true;
    let frame = 0;
    let radius = 0;
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, f: 0, tf: 0 };

    const resize = () => {
      const cap = Math.min(props.current.paused ? 2 : 2, dpr ?? 2);
      ratio = Math.min(window.devicePixelRatio || 1, cap);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      width = Math.max(1, wrap.clientWidth);
      height = Math.max(1, wrap.clientHeight);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      const p = props.current;
      const wr = wrap.getBoundingClientRect();
      const sx = wrap.offsetWidth ? wr.width / wrap.offsetWidth : 1;
      const sy = wrap.offsetHeight ? wr.height / wrap.offsetHeight : 1;
      let left = -1e5;
      let right = 1e5;
      let top = height * p.surfaceLevel;
      const el = p.surfaceRef?.current;
      if (el) {
        const r = el.getBoundingClientRect();
        left = (r.left - wr.left) / sx;
        right = (r.right - wr.left) / sx;
        top = (r.top - wr.top) / sy;
        if (frame % 20 === 0) {
          const cs = getComputedStyle(el);
          radius = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, (right - left) / 2, 60);
        }
      } else {
        radius = 0;
      }
      frame++;
      const bx = p.beamPosition * width;
      const beamT = introOn ? Math.pow(clamp01((clock - 0.12) / 0.78), 1.2) : 1;
      const splashT = introOn ? easeOut(clamp01((clock - 0.85) / 1.1)) : 1;
      const landT = introOn ? clamp01((clock - 0.78) / 0.5) : 1;
      const [cr, cg, cb] = hexToRgb(p.color);

      gl.uniform2f(U.uSize, width, height);
      gl.uniform1f(U.uDpr, ratio);
      gl.uniform1f(U.uBx, bx);
      gl.uniform3f(U.uSurf, left, top, right);
      gl.uniform1f(U.uRad, radius);
      gl.uniform3f(U.uCol, cr, cg, cb);
      gl.uniform1f(U.uInt, p.intensity);
      gl.uniform1f(U.uBw, p.beamWidth);
      gl.uniform1f(U.uFlare, p.flare);
      gl.uniform1f(U.uSpread, p.spread);
      gl.uniform1f(U.uSpill, p.spill);
      gl.uniform1f(U.uFog, p.fog);
      gl.uniform1f(U.uDust, p.dust);
      gl.uniform1f(U.uStreak, p.streaks);
      gl.uniform1f(U.uDots, p.dots);
      gl.uniform1f(U.uPulse, p.pulse);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uSeed, p.seed);
      gl.uniform1f(U.uBeamT, beamT);
      gl.uniform1f(U.uSplashT, splashT);
      gl.uniform1f(U.uLandT, landT);
      gl.uniform3f(U.uMouse, mouse.x, mouse.y, p.mouseInteraction ? mouse.f : 0);
      gl.uniform1f(U.uLight, p.theme === "light" ? 1 : 0);
      gl.uniform4f(U.uRev, imgOn ? 1 : 0, p.revealRadius, p.revealOpacity, imgAspect);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // A introdução roda uma vez por montagem; sem movimento reduzido ela é pulada.
    let introOn = introRef.current && !reduced.matches;

    const loop = () => {
      const now = performance.now();
      const real = (now - last) / 1000;
      const dt = Math.min(real, 0.1);
      last = now;
      const k = 1 - Math.pow(0.0005, dt);
      mouse.x += (mouse.tx - mouse.x) * k;
      mouse.y += (mouse.ty - mouse.y) * k;
      mouse.f += (mouse.tf - mouse.f) * k;
      if (!props.current.paused) {
        clock += Math.min(real, 1);
        time += dt * props.current.speed;
        if (introOn && clock > 2.6) introOn = false;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced.matches) {
        introOn = false;
        time = 4;
        draw();
        return;
      }
      if (!visible) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    redraw.current = () => {
      if (reduced.matches || !visible || props.current.paused) draw();
    };

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      const sx = wrap.offsetWidth ? r.width / wrap.offsetWidth : 1;
      const sy = wrap.offsetHeight ? r.height / wrap.offsetHeight : 1;
      mouse.tx = (e.clientX - r.left) / sx;
      mouse.ty = (e.clientY - r.top) / sy;
      if (mouse.f < 0.01) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      }
      mouse.tf = 1;
    };
    const onLeave = () => {
      mouse.tf = 0;
    };

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    ro.observe(wrap);
    io.observe(wrap);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    reduced.addEventListener("change", start);
    resize();
    start();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      reduced.removeEventListener("change", start);
      redraw.current = () => {};
      setImage.current = () => {};
      imgToken++;
      // Não chamar loseContext(): o canvas é reaproveitado se o efeito rodar de novo (StrictMode).
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dpr]);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",
        background: theme === "light" ? "#ffffff" : "#050507",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", pointerEvents: "none" }}
      />
      {children ? <div style={{ position: "relative", width: "100%", height: "100%" }}>{children}</div> : null}
    </div>
  );
}
