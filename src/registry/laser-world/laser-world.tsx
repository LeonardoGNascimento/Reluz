"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type LaserWorldProps = {
  /** Cor do feixe; a paleta inteira da luz e dos pontos sai dela. */
  color?: string;
  /** "dark": planeta preto e luz que brilha. "light": planeta branco e luz que vira tinta. "auto" segue o tema da página. */
  theme?: "dark" | "light" | "auto";
  /** Raio do planeta em relação à largura (1 = largura inteira). */
  planetSize?: number;
  /** Altura do topo do planeta, de 0 (topo) a 1 (base). */
  horizon?: number;
  /** Distância entre os pontos da superfície, em px. */
  dotGap?: number;
  /** Brilho da luz. */
  intensity?: number;
  /** Alcance do fluxo pela curva do planeta. */
  spread?: number;
  /** Névoa ao redor do feixe. */
  fog?: number;
  /** Poeira que desce junto com o feixe. */
  dust?: number;
  /** Fios finos de luz acompanhando o fluxo. */
  streaks?: number;
  /** Brilho extra onde o cursor passa; o feixe continua fixo no centro. */
  mouseInteraction?: boolean;
  /** Roda a queda do feixe ao aparecer. */
  intro?: boolean;
  /** Altura do componente. Padrão: preenche o pai (mínimo de 320px). */
  height?: number | string;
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
uniform vec2 uRes;        // px css
uniform float uDpr;
uniform float uTime;
uniform float uDrop;      // 0..1 queda do feixe
uniform float uReach;     // 0..1 abertura do fluxo
uniform vec3 uCol;
uniform float uDark;      // 1 = escuro
uniform float uPlanet, uHorizon, uGap, uInt, uSpread, uFog, uDust, uStreaks;
uniform vec2 uMouse;
uniform float uMouseF;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}
vec3 hueShift(vec3 c, float a) {
  const mat3 toYiq = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 toRgb = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 y = toYiq * c;
  float cs = cos(a), sn = sin(a);
  y.yz = mat2(cs, sn, -sn, cs) * y.yz;
  return clamp(toRgb * y, 0.0, 1.0);
}

void main() {
  vec2 P = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float W = uRes.x, H = uRes.y;
  float cx = 0.5 * W;
  float R = uPlanet * W;
  float top = uHorizon * H;
  vec2 C = vec2(cx, top + R);
  vec2 v = P - C;
  float d = length(v) - R;                // > 0 no céu
  float s = atan(v.x, -v.y) * R;          // comprimento de arco a partir do topo; + direita
  float bx = P.x - cx;
  float t = uTime;

  float L = 1.2 * uSpread * 0.28 * W;     // alcance máximo do fluxo, em px de arco
  float front = L * uReach;               // frente da onda durante a abertura
  float u = abs(s) / (L * 0.85);
  float aS = exp(-pow(u, 1.7)) * mix(0.68, 1.0, smoothstep(-0.55 * L, 0.55 * L, s));
  float frontMask = smoothstep(front, front - 70.0, abs(s)) * smoothstep(0.0, 0.25, uReach);
  float dd = max(d, 0.0);
  float above = max(top - P.y, 0.0);
  float ax = abs(bx);

  // Cabeça do feixe durante a queda: fuso com ponta branca
  float head = uDrop >= 1.0 ? 1.0e5 : mix(-6.0, top + 4.0, uDrop);
  float beamMask = smoothstep(head, head - 30.0, P.y);
  float taper = pow(smoothstep(head, head - 220.0, P.y), 0.45);
  float mouth = smoothstep(top - 60.0, top, P.y);
  float hw = (6.0 + 6.0 * clamp(P.y / (top * 0.55), 0.0, 1.0) + 8.0 * mouth * mouth) * mix(1.0, taper, 1.0 - step(0.999, uDrop));
  float wb = smoothstep(top - 10.0, top - 130.0, P.y);

  // Corrente: distância ao caminho feixe + curva (união suave: cotovelo arredondado)
  float kk = 30.0;
  float n = -kk * log(exp(-ax / kk) + exp(-dd / kk));
  float n0 = (hw * 0.8 + 3.0) * mix(1.0, taper, 1.0 - step(0.999, uDrop));

  float ridge = exp(-pow((n - n0) / 6.0, 2.0));
  float ridgeSoft = exp(-max(n - n0, 0.0) / 11.0) * smoothstep(hw * 0.4, n0, n);
  float fadeS = exp(-pow(abs(s) / (L * 0.9), 2.0));
  float beamInk = (0.42 * ridge * mix(0.5, 1.0, wb) + 0.5 * ridgeSoft * mix(0.04, 1.0, wb)) * mix(1.0, fadeS * frontMask, 1.0 - wb);

  // Lobos rente à superfície: mais densos junto ao horizonte, afinando para as pontas
  float lam = (16.0 + 0.2 * min(abs(s), 330.0)) * (1.0 - 0.75 * smoothstep(0.55 * L, 0.95 * L, abs(s)));
  lam *= mix(0.62, 1.0, smoothstep(-0.5 * L, 0.5 * L, s));
  float lift = 46.0 * exp(-abs(s) / 120.0);
  float lobe = aS * (1.0 - exp(-dd / 3.0)) * exp(-dd / lam) * frontMask * 1.7 * smoothstep(lift * 0.4, lift * 1.5 + 0.01, dd);
  lobe *= 1.0 - wb;

  float mistB = 0.2 * exp(-ax / 42.0) * smoothstep(0.0, 70.0, above) * smoothstep(head, head - 90.0, P.y);
  float flow = (beamInk + lobe + mistB * wb) * beamMask * step(0.0, d);

  float wob = 0.9 + 0.1 * sin(P.y * 0.04 - t * 2.0 + noise(vec2(P.y * 0.02, 3.0)) * 5.0);
  float ink = flow * mix(1.0, wob, wb);

  // Fios finos acompanhando o fluxo, mais visíveis perto do cotovelo
  float along = mix(s * 0.02, P.y * 0.015, wb);
  float sn2 = noise(vec2(along, t * 0.15));
  float lines = pow(max(0.0, sin(n * 1.3 + sn2 * 8.0 + noise(vec2(n * 0.2, along)) * 6.0)), 28.0);
  float elbow = max(exp(-length(vec2(bx, P.y - top)) / 120.0), wb * 0.7);
  ink *= 1.0 - uStreaks * 0.5 * lines * elbow * smoothstep(0.0, n0 + 6.0, n) * exp(-max(n - n0, 0.0) / 22.0);

  // Névoa larga e difusa
  float haze = fbm(vec2(P.x * 0.006, P.y * 0.004 + t * 0.03));
  float hazeZone = exp(-ax / (0.11 * W)) * beamMask * step(0.0, d);
  ink += uFog * 0.4 * haze * hazeZone * uReach * smoothstep(0.0, 40.0, above + 20.0);

  // Ponteiro
  vec2 pm = P - uMouse;
  ink += uMouseF * 0.30 * exp(-dot(pm, pm) / (110.0 * 110.0)) * step(0.0, d) * (0.5 + 0.5 * uReach);

  // Meio-tom: textura de pontos dentro da luz suave
  vec2 cell = fract(P / uGap) - 0.5;
  float dotM = smoothstep(1.15, 0.45, length(cell) * uGap);
  ink *= mix(1.0, 0.72 + 0.28 * dotM, smoothstep(0.35, 0.05, ink));

  // Poeira descendo junto com o feixe
  vec2 dp = vec2(P.x, P.y - t * 14.0) / 11.0;
  vec2 dc = floor(dp);
  float dh = hash(dc);
  vec2 dpos = vec2(hash(dc + 3.1), hash(dc + 7.7));
  float spark = step(1.0 - 0.07 * uDust, dh) * smoothstep(1.1, 0.2, length((fract(dp) - dpos) * 11.0));
  spark *= 0.5 + 0.5 * sin(t * 3.0 + dh * 40.0);
  spark *= smoothstep(0.03, 0.2, ink) * step(0.0, d);

  ink = (1.0 - exp(-ink * uInt));

  // Ponto quente no impacto e núcleo do feixe
  float hot = exp(-length(vec2(bx * 0.8, (P.y - top) * 1.1)) / 40.0) * smoothstep(0.9, 1.0, uDrop);
  float core = smoothstep(hw * 0.8 + 1.2, hw * 0.8 - 0.8, ax) * step(P.y, top + 2.0) * beamMask * step(0.0, d);
  float white = clamp(max(hot * step(0.0, d) * 1.1, core), 0.0, 1.0);

  // Cores: esquerda mais azul, direita mais violeta
  float side = smoothstep(-0.6 * L, 0.6 * L, s) * (1.0 - wb) + 0.5 * wb;
  vec3 cL = hueShift(uCol, 0.30);
  vec3 cR = hueShift(uCol, -0.12);
  vec3 ic = mix(cL, cR, side);

  vec4 outc;
  if (d >= 0.0) {
    if (uDark > 0.5) {
      vec3 glow = ic * ink * 1.35 + vec3(1.0) * white * 0.78 + vec3(1.0) * spark * ink * 1.4;
      outc = vec4(glow, clamp(ink * 0.35 + white * 0.9, 0.0, 1.0));
    } else {
      float a = clamp(ink * 0.80, 0.0, 1.0);
      a *= 1.0 - spark * 0.7;
      float aw = mix(a, 1.0, white);
      vec3 rgb = mix(ic * a, vec3(1.0), white);
      outc = vec4(rgb, aw);
    }
  } else {
    // Planeta com pontos que somem para baixo
    float depth = -d;
    float da = dotM * aS * exp(-depth / 46.0) * uReach;
    float edge = exp(-depth / 1.5) * aS * 0.35 * uReach;
    if (uDark > 0.5) {
      vec3 col = ic * (da * 1.7 + edge * 0.8);
      outc = vec4(col, 1.0);
    } else {
      vec3 col = mix(vec3(1.0), ic, clamp(da * 0.38 + edge * 0.18, 0.0, 1.0));
      outc = vec4(col, 1.0);
    }
  }
  gl_FragColor = outc;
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
    if (!gl.isContextLost()) console.warn("LaserWorld: shader não compilou", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

const easeOut = (x: number, p = 3) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), p);

export function LaserWorld({
  color = "#5b6cff",
  theme = "auto",
  planetSize = 0.9,
  horizon = 0.62,
  dotGap = 7,
  intensity = 1.8,
  spread = 1.5,
  fog = 0.2,
  dust = 1.6,
  streaks = 1,
  mouseInteraction = true,
  intro = true,
  height,
  maxDpr = 1.5,
  className,
  style,
  children,
}: LaserWorldProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const props = useRef({ color, theme, planetSize, horizon, dotGap, intensity, spread, fog, dust, streaks, mouseInteraction, intro });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = { color, theme, planetSize, horizon, dotGap, intensity, spread, fog, dust, streaks, mouseInteraction, intro };
    redraw.current();
  });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true, alpha: true });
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

    const names = ["uRes", "uDpr", "uTime", "uDrop", "uReach", "uCol", "uDark", "uPlanet", "uHorizon", "uGap", "uInt", "uSpread", "uFog", "uDust", "uStreaks", "uMouse", "uMouseF"] as const;
    const U = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<(typeof names)[number], WebGLUniformLocation | null>;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dpr = 1;
    let w = 1;
    let h = 1;
    let time = 0;
    let age = 0;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, f: 0, tf: 0 };

    const isDark = () => {
      const th = props.current.theme;
      if (th === "dark") return true;
      if (th === "light") return false;
      return !!wrap.closest(".dark, [data-theme=dark]");
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      w = Math.max(1, wrap.clientWidth);
      h = Math.max(1, wrap.clientHeight);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      const p = props.current;
      const settled = reduced.matches || !p.intro;
      const drop = settled ? 1 : Math.min(Math.max((age - 0.2) / 0.8, 0), 1);
      const reach = settled ? 1 : easeOut((age - 1.0) / 1.4, 2);
      const c = hexToRgb(p.color);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uDpr, canvas.width / w);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uDrop, drop);
      gl.uniform1f(U.uReach, reach);
      gl.uniform3f(U.uCol, c[0], c[1], c[2]);
      gl.uniform1f(U.uDark, isDark() ? 1 : 0);
      gl.uniform1f(U.uPlanet, p.planetSize);
      gl.uniform1f(U.uHorizon, p.horizon);
      gl.uniform1f(U.uGap, Math.max(2, p.dotGap));
      gl.uniform1f(U.uInt, p.intensity / 1.8);
      gl.uniform1f(U.uSpread, p.spread);
      gl.uniform1f(U.uFog, p.fog);
      gl.uniform1f(U.uDust, p.dust);
      gl.uniform1f(U.uStreaks, p.streaks);
      gl.uniform2f(U.uMouse, mouse.x, mouse.y);
      gl.uniform1f(U.uMouseF, p.mouseInteraction ? mouse.f : 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const k = 1 - Math.pow(0.0005, dt);
      mouse.x += (mouse.tx - mouse.x) * k;
      mouse.y += (mouse.ty - mouse.y) * k;
      mouse.f += (mouse.tf - mouse.f) * k;
      age += dt;
      time += dt;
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
      mouse.tx = (e.clientX - r.left) / sx;
      mouse.ty = (e.clientY - r.top) / sy;
      if (!mouse.tf) {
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
      style={{ position: "relative", overflow: "hidden", width: "100%", height: height ?? "100%", minHeight: 320, ...style }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", pointerEvents: "none" }}
      />
      {children ? <div style={{ position: "relative" }}>{children}</div> : null}
    </div>
  );
}
