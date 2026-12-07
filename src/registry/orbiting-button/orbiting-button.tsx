"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type CSSProperties, type FocusEvent } from "react";
import { useReducedMotion } from "motion/react";

export type OrbitingButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** O texto da pílula, com a luz que entra e varre. */
  label?: string;
  /** Altura da pílula em px; orbe e texto escalam junto. */
  size?: number;
  /** Multiplica a velocidade do orbe e da luz. */
  speed?: number;
  /** Congela tudo nesse instante (s), para pôster ou captura. */
  time?: number;
};

// Geometria proporcional à altura (valores medidos sobre uma pílula de 67 px).
const ORB = 0.829; // diâmetro do orbe
const PAD_L = 0.083;
const PAD_R = 0.341;
const GAP = 0.2;
const FONT = 0.403;

// Luz do rótulo: entra pela esquerda, assenta, espera e varre até o fim.
const CYCLE = 2.37; // s
const SWEEP = 0.72; // s
const REST = 0.168; // posição de repouso do centro da luz, em alturas
const HALF = 0.597; // meia largura da faixa de luz, em alturas
const BASE = 74;
const PEAK = 237;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_t;
uniform float u_ang;
uniform float u_env;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 2; i++) { v += a * noise(p); p = p * 2.03 + vec2(11.7, 3.1); a *= 0.5; }
  return v / 0.75;
}
vec3 ramp(float f){
  vec3 c0 = vec3(0.45, 0.60, 0.95);
  vec3 c1 = vec3(0.64, 0.52, 0.94);
  vec3 c2 = vec3(0.90, 0.42, 0.80);
  vec3 c3 = vec3(0.96, 0.38, 0.65);
  vec3 c4 = vec3(0.99, 0.62, 0.67);
  float x = clamp(f, 0.0, 1.0) * 4.0;
  if (x < 1.0) return mix(c0, c1, x);
  if (x < 2.0) return mix(c1, c2, x - 1.0);
  if (x < 3.0) return mix(c2, c3, x - 2.0);
  return mix(c3, c4, x - 3.0);
}

void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / (0.5 * u_res.y);
  float px = 2.0 / u_res.y;
  float r = length(p);
  float R = 0.965;
  float cov = 1.0 - smoothstep(R - px, R, r);
  if (cov <= 0.0) { gl_FragColor = vec4(0.0); return; }
  float t = u_t;

  // tinta: dobra de domínio em duas passadas
  vec2 q = p * 1.7;
  vec2 w1 = vec2(fbm(q + vec2(0.0, t * 0.11)), fbm(q + vec2(5.2, 1.3) - vec2(t * 0.09, 0.0)));
  q += 1.7 * (w1 - 0.5);
  vec2 w2 = vec2(fbm(q * 1.1 + vec2(1.7, 9.2) + t * 0.07), fbm(q * 1.1 + vec2(8.3, 2.8) - t * 0.06));
  float f = fbm(q + 1.4 * w2 + vec2(t * 0.05, 0.0));
  f = smoothstep(0.22, 0.68, f);
  f = mix(f, 0.5 + 0.5 * sin(f * 9.0 + 0.8), 0.4);
  f = 0.06 + 0.88 * f;
  vec3 col = ramp(f);
  float g = fbm(q * 1.3 + vec2(3.1, t * 0.08));
  col = mix(col, vec3(0.98, 0.82, 0.92), smoothstep(0.62, 0.9, g) * 0.3);

  // borda de vidro
  col = mix(col, vec3(1.0, 0.86, 0.95), smoothstep(0.6, 0.965, r) * 0.8);
  col = mix(col, vec3(1.0), smoothstep(0.86, 0.965, r) * 0.6);

  // tinta escura que orbita pela borda
  vec2 er = vec2(cos(u_ang), sin(u_ang));
  vec2 et = vec2(-er.y, er.x);
  vec2 pw = p + 0.3 * (vec2(fbm(p * 1.2 + t * 0.12), fbm(p * 1.2 + 3.7 - t * 0.1)) - 0.5);
  float xr = dot(pw, er);
  float xt = dot(pw, et);
  float s = (xt * xt) / 1.6 + (xr - 0.95) * (xr - 0.95) / 0.34;
  s /= max(u_env * u_env, 0.0001);
  float dk = (1.0 - smoothstep(0.4, 1.1, s)) * 0.97;
  vec3 inkc = mix(vec3(0.42, 0.22, 0.46), vec3(0.15, 0.05, 0.18), smoothstep(0.0, 0.6, 1.0 - s));
  col = mix(col, inkc, dk);

  // flor que respira
  float breath = 1.0 + 0.07 * sin(t * 1.75);
  float rot = 0.14 * sin(t * 1.05 + 0.6);
  float S = 0.48 * breath;
  float e = 10.0;
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 1.5707963 + rot;
    vec2 d = vec2(cos(a), sin(a));
    vec2 n = vec2(-d.y, d.x);
    vec2 l = vec2(dot(p, d), dot(p, n));
    e = min(e, length(vec2((l.x - 0.5 * S) / (0.5 * S), l.y / (0.37 * S))));
  }
  float dist = (e - 1.0) * 0.17 * S / 0.48;
  float lw = 1.05 * px;
  float line = 1.0 - smoothstep(lw * 0.5, lw * 0.5 + px, abs(dist));
  float inside = 1.0 - smoothstep(-px, px, dist);
  col = mix(col, vec3(1.0, 0.95, 0.98), inside * 0.2);
  col = mix(col, vec3(1.0), line * 0.55);
  col = mix(col, vec3(1.0), (1.0 - smoothstep(0.0, 0.03, r)) * 0.55);

  // poeira
  float ca = t * 0.05, cs = sin(ca), cc = cos(ca);
  vec2 dp = mat2(cc, -cs, cs, cc) * p * 7.5 + vec2(0.0, t * 0.07);
  vec2 gi = floor(dp);
  vec2 gf = fract(dp);
  float h = hash(gi + 17.0);
  float h2 = hash(gi + 41.0);
  vec2 off = vec2(0.2 + 0.6 * hash(gi + 3.0), 0.2 + 0.6 * hash(gi + 9.0));
  float dot_ = 1.0 - smoothstep(0.06, 0.15, length(gf - off));
  float tw = 0.45 + 0.55 * sin(t * (1.0 + h2 * 2.5) + h * 40.0);
  float lit = step(0.5, h) * dot_ * tw;
  col = mix(col, vec3(1.0), lit * 0.8 * smoothstep(0.97, 0.85, r));

  gl_FragColor = vec4(col * cov, cov);
}`;

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Posição do centro da luz (em alturas) e intensidade (0 a 1) no instante t do ciclo. */
function lightAt(t: number, labelW: number) {
  const u = ((t % CYCLE) + CYCLE) % CYCLE;
  const sweepAt = CYCLE - SWEEP;
  if (u >= sweepAt) {
    const s = (u - sweepAt) / SWEEP;
    const end = labelW + 1.13;
    return { c: REST + (end - REST) * (1 - (1 - s) * (1 - s)), a: 1 };
  }
  return {
    c: REST - (REST + 0.55) * Math.exp(-u / 0.3),
    a: 1 - Math.exp(-(u + 0.07) / 0.09),
  };
}

function gradientFor(c: number, a: number, h: number) {
  const g = Math.round(BASE + (PEAK - BASE) * a);
  const lo = `rgb(${BASE},${BASE},${BASE})`;
  const hi = `rgb(${g},${g},${g})`;
  return `linear-gradient(90deg, ${lo} ${((c - HALF) * h).toFixed(2)}px, ${hi} ${(c * h).toFixed(2)}px, ${lo} ${((c + HALF) * h).toFixed(2)}px)`;
}

/** Ângulo e tamanho da tinta escura: sobe do fundo, corre pela borda no sentido horário e some, a cada 8 s. */
function inkAt(t: number) {
  const v = (((t + 0.7) % 8) + 8) % 8 - 0.7;
  const env = smooth(-0.7, 0, v) * (1 - smooth(2.6, 6.2, v));
  return { ang: -Math.PI / 2 - (40 * Math.PI * v) / 180, env };
}

export function OrbitingButton({
  label = "Orbitando...",
  size = 67,
  speed = 1,
  time,
  className,
  style,
  onFocus,
  onBlur,
  ...rest
}: OrbitingButtonProps) {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const frozen = time !== undefined;
  const still = frozen || !!reduced;
  const clock = useRef({ speed, time, still, size });
  useEffect(() => {
    clock.current = { speed, time, still, size };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const labelEl = labelRef.current;
    if (!canvas || !labelEl) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    let prog: WebGLProgram | null = null;
    const fallback = () => {
      canvas.style.background = "radial-gradient(circle at 50% 50%, #e8a0d8 0%, #d77fc2 55%, #f3b4d0 100%)";
    };
    let vs: WebGLShader | null = null;
    let fs: WebGLShader | null = null;
    let buf: WebGLBuffer | null = null;
    let uRes: WebGLUniformLocation | null = null;
    let uT: WebGLUniformLocation | null = null;
    let uAng: WebGLUniformLocation | null = null;
    let uEnv: WebGLUniformLocation | null = null;
    if (gl) {
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type);
        if (!sh) return null;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
      };
      vs = compile(gl.VERTEX_SHADER, VERT);
      fs = compile(gl.FRAGMENT_SHADER, FRAG);
      if (vs && fs) {
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.useProgram(prog);
          buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          const loc = gl.getAttribLocation(prog, "a");
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          uRes = gl.getUniformLocation(prog, "u_res");
          uT = gl.getUniformLocation(prog, "u_t");
          uAng = gl.getUniformLocation(prog, "u_ang");
          uEnv = gl.getUniformLocation(prog, "u_env");
        } else prog = null;
      }
    }
    if (!prog) fallback();

    let labelW = 2.275;
    const measure = () => {
      const h = clock.current.size;
      labelW = labelEl.offsetWidth / h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.max(8, Math.round(h * ORB * dpr));
      if (canvas.width !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      if (gl && prog) gl.viewport(0, 0, px, px);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(labelEl);
    ro.observe(canvas);

    // o orbe começa com a tinta escura entrando; o relógio é local, então "Repetir" recomeça
    const OFFSET = 0.3;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let clk = 0;

    const draw = (t: number) => {
      const c = clock.current;
      const L = lightAt(t, labelW);
      labelEl.style.backgroundImage = gradientFor(L.c, L.a, c.size);
      if (gl && prog) {
        const ink = inkAt(t + OFFSET);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uT, t + OFFSET);
        gl.uniform1f(uAng, ink.ang);
        gl.uniform1f(uEnv, ink.env);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const c = clock.current;
      if (c.time !== undefined) {
        draw(c.time);
        return;
      }
      if (c.still) {
        draw(1.2);
        return;
      }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clk += dt * c.speed;
      draw(clk);
      if (visible) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };
    start();

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      // sem loseContext: o StrictMode remonta e reaproveita o canvas
      if (gl) {
        if (buf) gl.deleteBuffer(buf);
        if (prog) gl.deleteProgram(prog);
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
      }
    };
  }, [time, still, size]);

  const h = size;
  const orb = h * ORB;
  const btnStyle: CSSProperties = {
    position: "relative",
    isolation: "isolate",
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
    height: h,
    padding: `0 ${(PAD_R * h).toFixed(2)}px 0 ${(PAD_L * h).toFixed(2)}px`,
    gap: GAP * h,
    border: 0,
    borderRadius: 999,
    background: "linear-gradient(165deg, #171717 0%, #141414 40%, #121212 100%)",
    boxShadow: `0 0 0 1px rgba(0,0,0,.4), 0 ${(0.02 * h).toFixed(2)}px ${(0.04 * h).toFixed(2)}px rgba(0,0,0,.45), 0 ${(0.05 * h).toFixed(2)}px ${(0.13 * h).toFixed(2)}px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.05)`,
    color: `rgb(${BASE},${BASE},${BASE})`,
    fontFamily: "inherit",
    cursor: rest.disabled ? "default" : "pointer",
    opacity: rest.disabled ? 0.55 : 1,
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    ...style,
  };
  const ring = (el: HTMLButtonElement, on: boolean) => {
    el.style.outline = on ? "2px solid rgba(190,160,255,.9)" : "none";
    el.style.outlineOffset = on ? "3px" : "0";
  };
  const handleFocus = (e: FocusEvent<HTMLButtonElement>) => {
    onFocus?.(e);
    let vis = true;
    try {
      vis = e.currentTarget.matches(":focus-visible");
    } catch {
      /* sem :focus-visible */
    }
    ring(e.currentTarget, vis);
  };
  const handleBlur = (e: FocusEvent<HTMLButtonElement>) => {
    onBlur?.(e);
    ring(e.currentTarget, false);
  };
  const first = lightAt(0, 2.275);

  return (
    <button type="button" className={className} onFocus={handleFocus} onBlur={handleBlur} {...rest} style={btnStyle}>
      <span aria-hidden style={{ position: "relative", display: "block", flex: "none", width: orb, height: orb, borderRadius: "50%" }}>
        <canvas
          ref={canvasRef}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            borderRadius: "50%",
          }}
        />
      </span>
      <span
        ref={labelRef}
        style={{
          display: "block",
          whiteSpace: "nowrap",
          fontSize: FONT * h,
          lineHeight: 1,
          fontWeight: 590,
          letterSpacing: "-0.0235em",
          padding: `${(0.0322 * h).toFixed(2)}px 0 ${(0.0967 * h).toFixed(2)}px`,
          margin: `${(-0.0322 * h).toFixed(2)}px 0 ${(-0.0967 * h).toFixed(2)}px`,
          color: "transparent",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          backgroundImage: gradientFor(first.c, first.a, h),
        }}
      >
        {label}
      </span>
    </button>
  );
}
