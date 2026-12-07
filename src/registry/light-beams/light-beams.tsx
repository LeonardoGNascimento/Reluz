"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type LightBeamsProps = {
  /** Cor do fundo. */
  background?: string;
  /** Cor da luz. */
  color?: string;
  /** Quantidade de feixes (1 a 14). */
  count?: number;
  /** Inclinação média dos feixes, em graus. Positivo inclina para a esquerda embaixo. */
  angle?: number;
  /** Abertura do leque, em graus: o quanto cada feixe se afasta da inclinação média. */
  spread?: number;
  /** Velocidade do movimento. 0 congela. */
  speed?: number;
  /** Brilho dos feixes. */
  intensity?: number;
  /** Névoa e poeira no ar, de 0 a 1. */
  haze?: number;
  /** Os feixes inclinam em direção ao ponteiro. */
  interactive?: boolean;
  /** Limite de densidade de pixels. */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

const MAX_BEAMS = 14;

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uCount, uAngle, uSpread, uIntensity, uHaze, uTilt;
uniform vec3 uBg, uColor;

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  float aspect = uRes.x / uRes.y;
  // p.x em unidades de altura, p.y = 0 no topo, 1 embaixo.
  vec2 p = vec2(gl_FragCoord.x / uRes.y, 1.0 - gl_FragCoord.y / uRes.y);
  float t = uTime;

  // Névoa em movimento lento: modula a luz como poeira suspensa.
  float fog = fbm(p * vec2(2.2, 1.4) + vec2(t * 0.025, -t * 0.045));
  float fog2 = fbm(p * vec2(5.0, 3.0) + vec2(-t * 0.04, -t * 0.06) + 7.0);
  float fogMod = mix(1.0, 0.35 + 1.15 * fog + 0.35 * fog2, uHaze);

  float light = 0.0;
  for (int i = 0; i < ${MAX_BEAMS}; i++) {
    if (float(i) >= uCount) break;
    float fi = float(i);
    float h1 = hash11(fi + 1.0);
    float h2 = hash11(fi + 17.0);
    float h3 = hash11(fi + 41.0);

    float ox = aspect * (0.04 + 0.92 * (fi + 0.2 + 0.6 * h1) / uCount) + sin(t * (0.07 + h2 * 0.09) + h3 * 6.283) * 0.1;
    float a = uAngle + (h2 - 0.5) * uSpread + sin(t * (0.05 + h1 * 0.07) + h2 * 9.0) * 0.07 + uTilt * (0.5 + h3);
    vec2 d = vec2(-sin(a), cos(a));
    vec2 q = p - vec2(ox, -0.08);
    float along = dot(q, d);
    float perp = q.x * d.y - q.y * d.x;
    if (along < 0.0) continue;

    float w = 0.008 + 0.022 * h3 + along * (0.03 + 0.05 * h1);
    float core = exp(-(perp * perp) / (w * w));
    float soft = exp(-(perp * perp) / (w * w * 7.0)) * 0.22;
    float fade = exp(-along * (1.3 + h2 * 1.0)) * smoothstep(0.0, 0.06, along);
    float pulse = 0.65 + 0.35 * sin(t * (0.18 + h3 * 0.25) + h1 * 12.0);
    light += (core + soft) * fade * pulse * (0.35 + 0.65 * h3);
  }
  light *= fogMod;

  // Brilho de origem e véu de névoa perto do topo.
  float veil = exp(-p.y * 3.2) * (0.18 + 0.5 * fog) * uHaze;
  light += veil * 0.18;

  // Poeira: pontos pequenos que sobem devagar e só aparecem dentro da luz.
  float dust = 0.0;
  for (int l = 0; l < 2; l++) {
    float scale = l == 0 ? 38.0 : 66.0;
    vec2 g = p * scale + vec2(t * 0.6 * (l == 0 ? 1.0 : -0.7), -t * (l == 0 ? 1.1 : 1.8));
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float r = hash21(id + float(l) * 31.0);
    vec2 off = vec2(hash21(id + 3.0), hash21(id + 9.0)) - 0.5;
    float dd = length(f - off * 0.7);
    float tw = 0.5 + 0.5 * sin(t * (0.8 + r * 1.5) + r * 40.0);
    float sz = (l == 0 ? 0.07 : 0.05) * (0.6 + r);
    dust += step(0.55, r) * smoothstep(sz, 0.0, dd) * tw;
  }
  light += dust * uHaze * 0.9 * smoothstep(0.05, 0.5, light);

  float k = 1.0 - exp(-light * uIntensity * 1.6);
  vec3 col = mix(uBg, uColor, clamp(k, 0.0, 1.0));
  // Um pouco acima do branco: o centro do feixe aquece em direção ao branco.
  col += (uColor * 0.0 + vec3(1.0)) * smoothstep(0.75, 1.6, light * uIntensity) * 0.08;
  col += (hash21(gl_FragCoord.xy) - 0.5) * (1.5 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    if (!gl.isContextLost()) console.warn("LightBeams: shader não compilou", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function LightBeams({
  background = "#09090a",
  color = "#ffe9c4",
  count = 7,
  angle = 12,
  spread = 26,
  speed = 0.6,
  intensity = 1.2,
  haze = 0.6,
  interactive = true,
  maxDpr = 1.25,
  className,
  style,
  children,
}: LightBeamsProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Props vivem num ref: mudar um valor não recria o contexto WebGL.
  const props = useRef({ background, color, count, angle, spread, speed, intensity, haze, interactive });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = { background, color, count, angle, spread, speed, intensity, haze, interactive };
    redraw.current();
  });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    // Sem WebGL (ou shader falhou): fica só a cor de fundo do wrapper.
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

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const U = {
      res: u("uRes"), time: u("uTime"), count: u("uCount"), angle: u("uAngle"), spread: u("uSpread"),
      intensity: u("uIntensity"), haze: u("uHaze"), tilt: u("uTilt"), bg: u("uBg"), color: u("uColor"),
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let time = 12; // começa já com os feixes em posição agradável
    let last = performance.now();
    let raf = 0;
    let visible = true;
    let tilt = 0;
    let tiltTarget = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      const width = wrap.clientWidth;
      const height = wrap.clientHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      const p = props.current;
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.time, time);
      gl.uniform1f(U.count, Math.max(1, Math.min(MAX_BEAMS, Math.round(p.count))));
      gl.uniform1f(U.angle, (p.angle * Math.PI) / 180);
      gl.uniform1f(U.spread, (p.spread * Math.PI) / 180);
      gl.uniform1f(U.intensity, p.intensity);
      gl.uniform1f(U.haze, p.haze);
      gl.uniform1f(U.tilt, tilt);
      gl.uniform3fv(U.bg, hexToRgb(p.background));
      gl.uniform3fv(U.color, hexToRgb(p.color));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      time += dt * props.current.speed;
      tilt += (tiltTarget - tilt) * (1 - Math.pow(0.02, dt));
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced.matches || !visible) {
        draw();
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    redraw.current = () => {
      if (reduced.matches || !visible) draw();
    };

    const onMove = (e: PointerEvent) => {
      if (!props.current.interactive) return;
      const r = wrap.getBoundingClientRect();
      // Ponteiro à direita: feixes inclinam para a direita embaixo (ângulo negativo).
      tiltTarget = -((e.clientX - r.left) / r.width - 0.5) * 0.5;
    };
    const onLeave = () => {
      tiltTarget = 0;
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
      // Não chamar loseContext(): o canvas é reaproveitado se o efeito rodar de novo (StrictMode).
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [maxDpr]);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: "relative", overflow: "hidden", background, ...style }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
      {children ? <div style={{ position: "relative" }}>{children}</div> : null}
    </div>
  );
}
