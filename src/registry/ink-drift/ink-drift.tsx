"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type InkDriftProps = {
  /** Cor do fundo, por trás da tinta. */
  background?: string;
  /** As três tintas, da mais presente para a mais rara. */
  colors?: [string, string, string];
  /** Velocidade do movimento. 0 congela. */
  speed?: number;
  /** Tamanho das manchas. Valores maiores = manchas menores. */
  scale?: number;
  /** Quanto a tinta se dobra sobre si mesma. */
  warp?: number;
  /** Intensidade das linhas de contorno. 0 desliga. */
  bands?: number;
  /** Ruído de filme por cima da imagem. */
  grain?: number;
  /** O ponteiro empurra a tinta. */
  interactive?: boolean;
  /** Força do empurrão do ponteiro. */
  pointerStrength?: number;
  /** Limite de densidade de pixels, para poupar GPU em telas retina. */
  maxDpr?: number;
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
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBg, uA, uB, uC;
uniform float uScale, uWarp, uBands, uGrain, uPointer;
uniform vec2 uMouse;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = r * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  float unit = min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / unit * uScale;
  vec2 m = (uMouse - 0.5 * uRes) / unit * uScale;

  vec2 dm = p - m;
  p -= dm * uPointer * exp(-dot(dm, dm) * 1.6) * 0.6;

  float t = uTime;
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.10)), fbm(p + vec2(5.2, 1.3) - t * 0.08));
  vec2 r = vec2(fbm(p + uWarp * 4.0 * q + vec2(1.7, 9.2) + t * 0.12),
                fbm(p + uWarp * 4.0 * q + vec2(8.3, 2.8) - t * 0.10));
  float f = fbm(p + uWarp * 4.0 * r);

  vec3 col = mix(uBg, uA, smoothstep(0.2, 0.7, f));
  col = mix(col, uB, smoothstep(0.5, 0.95, length(q)) * 0.9);
  col = mix(col, uC, smoothstep(0.52, 0.82, r.x) * smoothstep(0.3, 0.65, f));

  float line = 1.0 - smoothstep(0.0, 0.05, abs(fract(f * 10.0) - 0.5));
  col = mix(col, col * 1.35 + 0.04, uBands * line);

  col += (hash(gl_FragCoord.xy + fract(t * 7.0) * 100.0) - 0.5) * uGrain;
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
    if (!gl.isContextLost()) console.warn("InkDrift: shader não compilou", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function InkDrift({
  background = "#0c0d0f",
  colors = ["#1f4e5a", "#e9dcc4", "#e2572b"],
  speed = 0.35,
  scale = 1.6,
  warp = 1,
  bands = 0,
  grain = 0.05,
  interactive = true,
  pointerStrength = 0.8,
  maxDpr = 1.5,
  className,
  style,
  children,
}: InkDriftProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Props vivem num ref: mudar um valor não recria o contexto WebGL.
  const props = useRef({ background, colors, speed, scale, warp, bands, grain, interactive, pointerStrength });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = { background, colors, speed, scale, warp, bands, grain, interactive, pointerStrength };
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
      res: u("uRes"), time: u("uTime"), bg: u("uBg"), a: u("uA"), b: u("uB"), c: u("uC"),
      scale: u("uScale"), warp: u("uWarp"), bands: u("uBands"), grain: u("uGrain"),
      pointer: u("uPointer"), mouse: u("uMouse"),
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dpr = 1;
    let time = 0;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    // Ponteiro suavizado: alvo e posição atual, em pixels do canvas.
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, force: 0, tforce: 0 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      const width = wrap.clientWidth;
      const height = wrap.clientHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (!mouse.force) {
        mouse.x = mouse.tx = canvas.width / 2;
        mouse.y = mouse.ty = canvas.height / 2;
      }
    };

    const draw = () => {
      const p = props.current;
      const [bg, a, b, c] = [p.background, ...p.colors].map(hexToRgb);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.time, time);
      gl.uniform3fv(U.bg, bg);
      gl.uniform3fv(U.a, a);
      gl.uniform3fv(U.b, b);
      gl.uniform3fv(U.c, c);
      gl.uniform1f(U.scale, p.scale);
      gl.uniform1f(U.warp, p.warp);
      gl.uniform1f(U.bands, p.bands);
      gl.uniform1f(U.grain, p.grain);
      gl.uniform1f(U.pointer, p.interactive ? p.pointerStrength * mouse.force : 0);
      gl.uniform2f(U.mouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const k = 1 - Math.pow(0.001, dt);
      mouse.x += (mouse.tx - mouse.x) * k;
      mouse.y += (mouse.ty - mouse.y) * k;
      mouse.force += (mouse.tforce - mouse.force) * k;
      time += dt * props.current.speed;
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
      const r = canvas.getBoundingClientRect();
      const sx = canvas.offsetWidth ? r.width / canvas.offsetWidth : 1;
      const sy = canvas.offsetHeight ? r.height / canvas.offsetHeight : 1;
      mouse.tx = ((e.clientX - r.left) / sx) * dpr;
      mouse.ty = (canvas.offsetHeight - (e.clientY - r.top) / sy) * dpr;
      mouse.tforce = 1;
    };
    const onLeave = () => {
      mouse.tforce = 0;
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
