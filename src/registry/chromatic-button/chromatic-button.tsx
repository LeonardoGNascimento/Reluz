"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

export type ChromaticColorMode = "fixed" | "gradient-2" | "gradient-3" | "spectrum";
export type ChromaticHoverEffect = "none" | "brighten" | "flow" | "spotlight";
export type ChromaticEntrance = "blur-up" | "zoom" | "none";

export type ChromaticButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color" | "children"> & {
  /** Velocidade do fluxo de cor e dos reflexos. 0 congela o quadro atual. */
  speed?: number;
  /** Matiz inicial do espectro, cor fixa ou primeira parada do degradê (hexadecimal). */
  color?: string;
  /** Espectro completo, cor fixa, ou degradê entre duas ou três cores. */
  colorMode?: ChromaticColorMode;
  /** Segunda cor do degradê (modos de 2 e 3 cores). */
  color2?: string;
  /** Terceira cor do degradê (modo de 3 cores). */
  color3?: string;
  /** Suaviza a borda dos reflexos projetados. */
  feather?: number;
  /** Raio do canto em % do lado menor. 50 deixa um botão largo em pílula e um quadrado em círculo. */
  borderRadius?: number;
  /** Ângulo da projeção esférica, em graus. */
  projectionScale?: number;
  /** Brilho do campo de cor e dos reflexos da borda. */
  intensity?: number;
  /** Grão fino e fixo sobre a cor. 0 remove. */
  grain?: number;
  /** Deslocamento da posição inicial, de 0 a 100. */
  phase?: number;
  /** Semente da variação do campo. */
  seed?: number;
  /** Segura o quadro atual; ao soltar, segue de onde parou. */
  paused?: boolean;
  /** Efeito ao passar o mouse ou focar com o teclado. */
  hoverEffect?: ChromaticHoverEffect;
  /** Animação de montagem. */
  entrance?: ChromaticEntrance;
  /** Multiplicador da velocidade da entrada. */
  entranceSpeed?: number;
  /** Desfoque inicial da entrada "blur-up", em px. */
  entranceBlur?: number;
  /** Subida da entrada "blur-up", em px. */
  entranceDistance?: number;
  /** Escala inicial da entrada "zoom" (0,65 = 65%). */
  entranceScale?: number;
  children?: ReactNode;
};

/* ------------------------------------------------------------------ */
/* Shader: um retângulo arredondado "projetado numa esfera".           */
/* A normal de cada pixel gira conforme a distância até a borda; o     */
/* ambiente refletido é um campo de matiz que flui com o tempo.        */
/* ------------------------------------------------------------------ */

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_time;
uniform float u_hue;
uniform float u_hover;
uniform vec2 u_pointer;
uniform float u_radius;
uniform float u_proj;
uniform float u_feather;
uniform float u_intensity;
uniform float u_grain;
uniform float u_seed;
uniform vec3 u_base;
uniform float u_spectrum;

float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}
vec3 hsv(float h, float s, float v) {
  vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return v * mix(vec3(1.0), k, s);
}
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 half_ = u_size * 0.5;
  vec2 p = gl_FragCoord.xy / u_dpr - half_;
  float r = min(u_radius, min(half_.x, half_.y));
  float d = sdRound(p, half_, r);
  float alpha = 1.0 - smoothstep(-0.6, 0.6, d);
  if (alpha <= 0.0) { gl_FragColor = vec4(0.0); return; }

  // profundidade normalizada: 0 no miolo, 1 na borda
  float L = min(half_.x, half_.y);
  float rho = 1.0 - clamp(-d / L, 0.0, 1.0);
  vec2 e = vec2(0.75, 0.0);
  vec2 g = vec2(
    sdRound(p + e.xy, half_, r) - sdRound(p - e.xy, half_, r),
    sdRound(p + e.yx, half_, r) - sdRound(p - e.yx, half_, r));
  g = length(g) > 1e-4 ? normalize(g) : vec2(0.0, 1.0);

  // direção do reflexo: ângulo cresce com a distância da borda (projeção ~175 graus)
  float a = radians(u_proj) * pow(rho, 2.1);
  vec3 R = vec3(g * sin(a), cos(a));

  // luz que passeia pelo botão; no spotlight ela segue o ponteiro
  float la = 0.8 * cos(6.2831853 * u_time / 22.5 + u_seed * 0.0);
  vec2 ld = vec2(cos(la + 0.2), sin(la + 0.2));
  if (u_hover > 0.0 && length(u_pointer) > 0.01) ld = normalize(mix(ld, normalize(u_pointer), u_hover));
  float facing = dot(g, ld);                 // 1 virado para a luz, -1 de costas

  float hueNow = u_hue;
  float edgeW = smoothstep(0.78, 1.0, rho);
  float rimW = smoothstep(0.92, 1.0, rho);
  float ph = 0.35 * sin(u_time * 0.31 + u_seed);
  float env = smoothstep(-0.12, 0.28, dot(p / max(half_.x, half_.y), vec2(cos(ph), sin(ph))) - 0.12 - 0.4 * sin(u_time * 0.23 + 1.0));
  float shift = (R.x * 0.9 + R.y * 0.25) * (30.0 * edgeW + 52.0 * rimW) * u_spectrum;
  shift += (env - 0.5) * 12.0 * u_spectrum * smoothstep(0.2, 0.6, rho);
  shift += sin(u_time * 0.9 + u_seed) * 3.0 * u_spectrum * edgeW;
  hueNow += shift;

  // luminância
  float v = 1.06;
  float hh = mod(hueNow, 360.0);
  float dg = abs(hh - 112.0); dg = min(dg, 360.0 - dg);
  v -= u_spectrum * 0.2 * exp(-dg * dg / 1800.0);
  v *= 0.91 + 0.09 * env;                                                  // reflexo largo: um lado mais claro
  v *= 1.0 - 0.5 * max(-facing, 0.0) * smoothstep(0.62, 1.0, rho);       // crescente escuro do lado oposto à luz
  v += 0.1 * max(-g.y, 0.0) * smoothstep(0.5, 0.95, rho);                  // faixa clara embaixo
  float rim = smoothstep(0.9, 1.0, rho);
  v *= 1.0 - 0.6 * rim * smoothstep(0.2, -0.8, facing);                  // linha escura da borda
  v += 0.16 * rim * smoothstep(0.0, 1.0, facing) * (u_feather / 100.0);
  v *= u_intensity / 1.4;
  v *= 1.0 + 0.14 * u_hover;

  vec3 col;
  if (u_spectrum > 0.5) {
    col = hsv(fract(hueNow / 360.0), 0.86 - 0.06 * rim, clamp(v, 0.0, 1.25));
  } else {
    col = u_base * clamp(v * 1.02, 0.0, 1.4);
    col += vec3(0.2) * rim * smoothstep(0.1, 1.0, facing) * u_intensity / 1.4;
  }
  float n = hash(gl_FragCoord.xy + u_seed) - 0.5;
  col += n * u_grain * 0.26;
  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0.69, 0.15, 1];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function rgbToHue([r, g, b]: [number, number, number]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d === 0) return 0;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number];
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Ciclo do espectro: ~13,5 unidades de tempo, um pouco mais lento no azul. */
const hueRate = (h: number) => 24.6 + 7 * Math.cos(((h - 55) * Math.PI) / 180);

type Live = Required<
  Pick<
    ChromaticButtonProps,
    "speed" | "color" | "colorMode" | "color2" | "color3" | "feather" | "borderRadius" | "projectionScale" | "intensity" | "grain" | "phase" | "seed" | "paused" | "hoverEffect"
  >
> & { disabled: boolean };

export const ChromaticButton = forwardRef<HTMLButtonElement, ChromaticButtonProps>(function ChromaticButton(
  {
    speed = 0.7,
    color = "#b126ff",
    colorMode = "spectrum",
    color2 = "#ff177c",
    color3 = "#35d3ff",
    feather = 100,
    borderRadius = 50,
    projectionScale = 174.7,
    intensity = 1.4,
    grain = 0.105,
    phase = 0,
    seed = 7,
    paused = false,
    hoverEffect = "brighten",
    entrance = "blur-up",
    entranceSpeed = 1,
    entranceBlur = 10,
    entranceDistance = 20,
    entranceScale = 0.65,
    children = "Começar agora",
    className,
    style,
    disabled = false,
    type = "button",
    onPointerEnter,
    onPointerLeave,
    onPointerMove,
    onFocus,
    onBlur,
    ...rest
  },
  ref,
) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useImperativeHandle(ref, () => btnRef.current as HTMLButtonElement);

  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const live = useRef<Live>({ speed, color, colorMode, color2, color3, feather, borderRadius, projectionScale, intensity, grain, phase, seed, paused, hoverEffect, disabled });
  const hoverTarget = useRef(0);
  const pointer = useRef<[number, number]>([0, 0]);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    live.current = { speed, color, colorMode, color2, color3, feather, borderRadius, projectionScale, intensity, grain, phase, seed, paused, hoverEffect, disabled };
    if (disabled) hoverTarget.current = 0;
    wake.current();
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const reducedRef = useRef(false);
  useEffect(() => {
    reducedRef.current = reduced;
    wake.current();
  }, [reduced]);

  // ---- WebGL ----
  useEffect(() => {
    const canvas = canvasRef.current!;
    const btn = btnRef.current!;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false }) as WebGLRenderingContext | null;
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ["u_size", "u_dpr", "u_time", "u_hue", "u_hover", "u_pointer", "u_radius", "u_proj", "u_feather", "u_intensity", "u_grain", "u_seed", "u_base", "u_spectrum"]) {
      U[n] = gl.getUniformLocation(prog, n);
    }
    gl.clearColor(0, 0, 0, 0);

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      w = btn.clientWidth;
      h = btn.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      const rad = (Math.min(w, h) * live.current.borderRadius) / 100;
      btn.style.borderRadius = `${rad}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(btn);

    let visible = true;
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) wake.current();
    });
    io.observe(btn);

    let time = 0;
    const startHue = () => rgbToHue(hexToRgb(live.current.color)) + 30 + live.current.phase * 3.6;
    let hue = startHue();
    let lastPhase = live.current.phase;
    let lastColor = live.current.color;
    let hover = 0;
    let last = 0;
    let raf = 0;
    let started = false;

    const draw = () => {
      const p = live.current;
      const tt = time + p.phase * 0.225;
      const rgbA = hexToRgb(p.color);
      let base = rgbA as [number, number, number];
      if (p.colorMode === "gradient-2") {
        base = mix3(rgbA, hexToRgb(p.color2), smooth(0.5 - 0.5 * Math.cos((time * 6.2831853) / 13.5)));
      } else if (p.colorMode === "gradient-3") {
        const c = [rgbA, hexToRgb(p.color2), hexToRgb(p.color3)];
        const x = (((time / 13.5) % 1) + 1) % 1 * 3;
        const i = Math.floor(x);
        base = mix3(c[i % 3], c[(i + 1) % 3], smooth(x - i));
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.u_size, w, h);
      gl.uniform1f(U.u_dpr, canvas.width / Math.max(w, 1));
      gl.uniform1f(U.u_time, tt);
      gl.uniform1f(U.u_hue, hue);
      gl.uniform1f(U.u_hover, hover);
      gl.uniform2f(U.u_pointer, pointer.current[0], pointer.current[1]);
      gl.uniform1f(U.u_radius, (Math.min(w, h) * p.borderRadius) / 100);
      gl.uniform1f(U.u_proj, p.projectionScale);
      gl.uniform1f(U.u_feather, p.feather);
      gl.uniform1f(U.u_intensity, p.intensity);
      gl.uniform1f(U.u_grain, p.grain);
      gl.uniform1f(U.u_seed, p.seed);
      gl.uniform3f(U.u_base, base[0], base[1], base[2]);
      gl.uniform1f(U.u_spectrum, p.colorMode === "spectrum" ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!started) {
        started = true;
        setReady(true);
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const p = live.current;
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0;
      last = now;
      if (p.phase !== lastPhase || p.color !== lastColor) {
        hue = startHue();
        lastPhase = p.phase;
        lastColor = p.color;
      }
      // hover: sobe e desce em ~0,2 s
      const target = p.disabled || p.hoverEffect === "none" ? 0 : hoverTarget.current;
      hover += (target - hover) * (1 - Math.exp(-dt * 16));
      if (Math.abs(target - hover) < 0.002) hover = target;
      const still = p.paused || reducedRef.current;
      const flow = p.hoverEffect === "flow" ? 1 + 2.2 * hover : 1;
      if (!still) {
        const du = dt * (p.speed / 0.7) * flow;
        time += du;
        hue = (hue + hueRate(hue) * du) % 360;
      }
      draw();
      const settling = hover !== target;
      if (!still || settling) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    wake.current = start;
    start();

    return () => {
      wake.current = () => {};
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  // ---- movimento do botão (hover "spotlight" elástico, entrada) ----
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const spring = { stiffness: 220, damping: 13, mass: 0.8 };
  const x = useSpring(px, spring);
  const y = useSpring(py, spring);
  const scaleX = useSpring(sx, spring);
  const scaleY = useSpring(sy, spring);

  const point = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      const el = btnRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      // escala do ancestral com transform: o rect vem encolhido, o deslocamento é em unidades de layout
      const k = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      pointer.current = [nx * (r.width / Math.min(r.width, r.height)), -ny];
      if (live.current.hoverEffect === "spotlight" && !live.current.disabled) {
        const ex = e.clientX - (r.left + r.width / 2);
        const ey = e.clientY - (r.top + r.height / 2);
        px.set((ex / k) * 0.22);
        py.set((ey / k) * 0.28);
        sx.set(1 + Math.min(Math.abs(nx), 1) * 0.07);
        sy.set(1 - Math.min(Math.abs(nx), 1) * 0.04 + Math.min(Math.abs(ny), 1) * 0.02);
      }
      wake.current();
    },
    [px, py, sx, sy],
  );

  const settle = () => {
    px.set(0);
    py.set(0);
    sx.set(1);
    sy.set(1);
  };

  const spot = hoverEffect === "spotlight" && !disabled && !reduced;
  const lift = hoverEffect === "brighten" && !disabled && !reduced;

  const dur = (entrance === "zoom" ? 0.6 : 0.7) / Math.max(entranceSpeed, 0.05);
  const initial =
    reduced || entrance === "none"
      ? false
      : entrance === "zoom"
        ? { opacity: 0, scale: entranceScale }
        : { opacity: 0, y: entranceDistance, filter: `blur(${entranceBlur}px)` };
  const animate = entrance === "zoom" ? { opacity: 1, scale: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" };

  const radiusCss = borderRadius >= 50 ? 9999 : `${borderRadius}%`;
  const fallback = `radial-gradient(ellipse at 35% 0%, color-mix(in srgb, ${color} 70%, #000), color-mix(in srgb, ${color} 6%, #000) 70%)`;

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled}
      data-hover-effect={hoverEffect}
      data-entrance={entrance}
      data-renderer={ready ? "webgl" : "css"}
      className={`focus-visible:outline-2 focus-visible:outline-[#d8b8ff] ${className ?? ""}`}
      initial={initial}
      animate={animate}
      transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
      whileHover={lift ? { translateY: -2, transition: { duration: 0.22 } } : undefined}
      onPointerEnter={(e) => {
        onPointerEnter?.(e as never);
        if (e.pointerType === "mouse" || e.pointerType === "pen") hoverTarget.current = 1;
        wake.current();
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e as never);
        hoverTarget.current = 0;
        pointer.current = [0, 0];
        settle();
        wake.current();
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e as never);
        point(e as never);
      }}
      onFocus={(e) => {
        onFocus?.(e as never);
        if (e.currentTarget.matches(":focus-visible")) {
          hoverTarget.current = 1;
          wake.current();
        }
      }}
      onBlur={(e) => {
        onBlur?.(e as never);
        hoverTarget.current = 0;
        wake.current();
      }}
      style={
        {
          position: "relative",
          isolation: "isolate",
          display: "inline-grid",
          placeItems: "center",
          boxSizing: "border-box",
          minWidth: 165.25,
          height: 48,
          minHeight: 48,
          padding: "0 16px",
          border: 0,
          borderRadius: radiusCss,
          background: ready ? "transparent" : fallback,
          color: "#fff",
          fontFamily: "inherit",
          fontSize: 14,
          fontWeight: 400,
          lineHeight: "20px",
          letterSpacing: "-0.13px",
          whiteSpace: "nowrap",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.45 : undefined,
          WebkitTapHighlightColor: "transparent",
          outlineOffset: 5,
          ...(spot ? { x, y, scaleX, scaleY } : null),
          ...style,
        } as CSSProperties
      }
      {...(rest as object)}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        data-renderer={ready ? "webgl" : "css"}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
      />
      <span style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 8 }}>{children}</span>
    </motion.button>
  );
});
