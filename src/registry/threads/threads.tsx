"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export type ThreadsProps = {
  /** Cor dos fios. Qualquer cor CSS ou RGB 0 a 1. Padrão: a cor do texto (currentColor). */
  color?: string | [number, number, number];
  /** Cor para a qual os fios externos se misturam. Omita para uma cor única. */
  accentColor?: string | [number, number, number];
  /** Quantidade de fios (1 a 200). */
  lineCount?: number;
  /** Largura dos fios. */
  thickness?: number;
  /** Quanto os fios se suavizam ao se separar. 0 mantém todos nítidos. */
  softness?: number;
  /** Altura das ondas. */
  amplitude?: number;
  /** Espaçamento entre os fios. 0 faz todos partirem de uma única linha. */
  distance?: number;
  /** Quantas ondas percorrem cada fio. */
  waves?: number;
  /** Velocidade da animação. 0 mantém os fios parados. */
  speed?: number;
  /** Onde o primeiro fio sai do feixe, de 0 (início) a 1 (fim). */
  split?: number;
  /** Quão gradualmente os outros fios se soltam depois do primeiro. */
  fray?: number;
  /** Direção dos fios, em graus. */
  angle?: number;
  /** Quanto os fios externos esmaecem, de 0 a 1. */
  taper?: number;
  /** Brilho dos fios, de 0,25 a 2. */
  brightness?: number;
  /** Quanto os fios se afastam ao redor do cursor, de 0 a 1. */
  parting?: number;
  /** O cursor conduz as ondas: lateral desloca, vertical muda a altura. */
  enableMouseInteraction?: boolean;
  /** Esmaece as bordas, de 0 a 1. */
  fade?: number;
  /** Opacidade do efeito inteiro. */
  opacity?: number;
  /** Altera o padrão das ondas. */
  seed?: number;
  /** Congela a animação. */
  paused?: boolean;
  /** Limite de densidade de pixels. */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
};

const MAX_LINES = 200;

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uCount, uThick, uSoft, uAmp, uDist, uWaves, uSplit, uFray, uAngle, uTaper, uBright, uParting, uFade, uOpacity, uSeed, uAccentMix;
uniform vec2 uMouse;      // -0.5..0.5 em unidades de altura (x já multiplicado pelo aspecto)
uniform vec2 uDrive;      // condução das ondas: x desloca, y muda a altura
uniform vec3 uColor, uAccent;

const float TAU = 6.2831853;

// Geometria medida na referência, no referencial girado pelo ângulo (fios retos na horizontal):
// todos partem de um feixe horizontal; cada fio cai num S (os de baixo caem mais e antes),
// passa por uma barriga e sobe de novo, convergindo para a direita. O início de cada fio
// anda na diagonal: os de cima começam mais à direita.
float curve(float ut, float f, float t, float base, float start, float amp) {
  float u = (ut + uDrive.x * 0.3) * 1.05 / uWaves;
  // Fases lentas e diferentes por fio: a forma quase não muda, só ondula e os vizinhos se cruzam.
  float ph = f * 7.0 + uSeed * 1.7;
  float a = 0.285 + (1.0 - f) * 0.23 + 0.03 * sin(t * 0.55 + ph) + 0.015 * sin(t * 0.9 - f * 11.0);
  float b = max(0.75 - (1.0 - f) * 0.64, 0.46) + 0.025 * sin(t * 0.45 + ph * 0.6);
  float drop = (0.11 + 0.29 * f) * amp / 1.7 * (1.0 + 0.07 * sin(t * 0.6 + f * 4.0 + uSeed));
  float low = base - drop;
  float vEnd = 0.25 - 0.38 * smoothstep(0.0, 0.8, f);
  float y = base;
  y -= drop * smoothstep(a - 0.15, a + 0.15, u);
  y += (vEnd - low) * smoothstep(b - 0.12, b + 0.12, u);
  // Pequena barriga do pé, antes da queda.
  y += 0.022 * f * sin(clamp((u - 0.12) / max(a - 0.12, 0.1), 0.0, 1.0) * 3.14159);
  return y;
}

void main() {
  float H = uRes.y;
  float aspect = uRes.x / H;
  vec2 p = vec2(gl_FragCoord.x / H - aspect * 0.5, gl_FragCoord.y / H - 0.5);
  float c = cos(uAngle), s = sin(uAngle);
  float u = p.x * c + p.y * s;
  float v = -p.x * s + p.y * c;
  float extent = aspect * abs(c) + abs(s);
  float ut = u / extent + 0.5;
  float px = 1.0 / H;
  float amp = uAmp * (1.0 + uDrive.y);
  float t = uTime;

  // Posição do cursor no mesmo referencial.
  vec2 m = uMouse;
  float mv = -m.x * s + m.y * c;
  float mu = m.x * c + m.y * s;

  float keep = 1.0;
  float tint = 0.0;
  float eps = 0.004;
  float n = max(uCount - 1.0, 1.0);
  for (int i = 0; i < ${MAX_LINES}; i++) {
    if (float(i) >= uCount) break;
    float f = float(i) / n;                 // 0 = fio de cima, 1 = fio de baixo
    float start = 0.2 + uSplit + (1.0 - f) * uFray * 0.55;
    float base = 0.358 - f * uDist * 1.55;
    float c0 = curve(ut, f, t, base, start, amp);
    float c1 = curve(ut + eps, f, t, base, start, amp);
    float slope = (c1 - c0) / (eps * extent);

    // Afasta os fios do cursor.
    if (uParting > 0.0) {
      float du = u - mu;
      float g = exp(-(du * du) / 0.05);
      float side = clamp((c0 - mv) * 14.0, -1.0, 1.0);
      c0 += side * uParting * 0.16 * g * exp(-abs(c0 - mv) * 3.0);
    }

    float ramp = smoothstep(start, start + 0.3, ut);
    float soft = 1.0 + uSoft * (1.0 - f) * ramp * 6.0;
    float onset = smoothstep(start - 0.1, start + 0.06, ut);
    float hw = uThick * 0.6 * px * soft * mix(0.6, 1.0, onset);
    float aa = px * 0.8;
    float d = abs(v - c0) / sqrt(1.0 + slope * slope);
    float a = 1.0 - smoothstep(hw - aa, hw + aa * soft, d);
    a *= pow(1.0 / soft, 0.85);
    float edge = 1.0 - uTaper * 0.55 * pow(1.0 - f, 1.5);
    float lead = mix(0.1, 1.0, onset);
    a *= edge * lead * uBright * 0.85;
    a = clamp(a, 0.0, 1.0);
    tint += a * keep * (1.0 - f);
    keep *= 1.0 - a;
  }
  float cov = 1.0 - keep;

  // Borda: esmaece nas margens.
  vec2 q = gl_FragCoord.xy / uRes;
  float e = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y));
  cov *= mix(1.0, smoothstep(0.0, 0.32, e), uFade);
  cov *= uOpacity;

  vec3 col = uColor;
  if (uAccentMix > 0.0) col = mix(uColor, uAccent, clamp(tint / max(cov, 0.001), 0.0, 1.0));
  gl_FragColor = vec4(col * cov, cov);
}
`;

function parseColor(value: string | [number, number, number], probe: HTMLElement | null): [number, number, number] {
  if (Array.isArray(value)) return value;
  const el = probe ?? document.body;
  const prev = el.style.color;
  el.style.color = "";
  el.style.color = value;
  const resolved = getComputedStyle(el).color; // "rgb(r, g, b)" ou "rgba(...)" / "color(srgb ...)"
  el.style.color = prev;
  const nums = resolved.match(/[\d.]+/g)?.map(Number);
  if (!nums || nums.length < 3) return [0.1, 0.1, 0.1];
  if (resolved.startsWith("color(")) return [nums[nums.length - 3] ?? 0, nums[nums.length - 2] ?? 0, nums[nums.length - 1] ?? 0].slice(-3) as [number, number, number];
  return [nums[0] / 255, nums[1] / 255, nums[2] / 255];
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    if (!gl.isContextLost()) console.warn("Threads: shader não compilou", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function Threads({
  color = "currentColor",
  accentColor,
  lineCount = 90,
  thickness = 0.6,
  softness = 1.3,
  amplitude = 1.7,
  distance = 0.4,
  waves = 1.05,
  speed = 0.6,
  split = 0.04,
  fray = 0.5,
  angle = 25,
  taper = 0.85,
  brightness = 1.4,
  parting = 0,
  enableMouseInteraction = false,
  fade = 0,
  opacity = 1,
  seed = 0,
  paused = false,
  maxDpr = 1.5,
  className,
  style,
}: ThreadsProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const props = useRef({
    color, accentColor, lineCount, thickness, softness, amplitude, distance, waves, speed, split, fray, angle,
    taper, brightness, parting, enableMouseInteraction, fade, opacity, seed, paused,
  });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = {
      color, accentColor, lineCount, thickness, softness, amplitude, distance, waves, speed, split, fray, angle,
      taper, brightness, parting, enableMouseInteraction, fade, opacity, seed, paused,
    };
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
    gl.clearColor(0, 0, 0, 0);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const names = [
      "uRes", "uTime", "uCount", "uThick", "uSoft", "uAmp", "uDist", "uWaves", "uSplit", "uFray", "uAngle", "uTaper",
      "uBright", "uParting", "uFade", "uOpacity", "uSeed", "uAccentMix", "uMouse", "uDrive", "uColor", "uAccent",
    ];
    const U: Record<string, WebGLUniformLocation | null> = {};
    for (const nm of names) U[nm] = gl.getUniformLocation(prog, nm);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let time = 0.3;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const drive = { x: 0, y: 0, tx: 0, ty: 0 };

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
      const aspect = canvas.width / canvas.height;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uCount, Math.max(1, Math.min(MAX_LINES, Math.round(p.lineCount))));
      gl.uniform1f(U.uThick, p.thickness * (canvas.height / 500) ** 0.0 * Math.min(window.devicePixelRatio || 1, maxDpr));
      gl.uniform1f(U.uSoft, p.softness);
      gl.uniform1f(U.uAmp, p.amplitude);
      gl.uniform1f(U.uDist, p.distance);
      gl.uniform1f(U.uWaves, p.waves);
      gl.uniform1f(U.uSplit, p.split);
      gl.uniform1f(U.uFray, p.fray);
      gl.uniform1f(U.uAngle, (p.angle * Math.PI) / 180);
      gl.uniform1f(U.uTaper, p.taper);
      gl.uniform1f(U.uBright, p.brightness);
      gl.uniform1f(U.uParting, p.parting);
      gl.uniform1f(U.uFade, p.fade);
      gl.uniform1f(U.uOpacity, p.opacity);
      gl.uniform1f(U.uSeed, p.seed);
      gl.uniform1f(U.uAccentMix, p.accentColor ? 1 : 0);
      gl.uniform2f(U.uMouse, mouse.x * aspect, mouse.y);
      gl.uniform2f(U.uDrive, drive.x, drive.y);
      gl.uniform3fv(U.uColor, parseColor(p.color, wrap));
      gl.uniform3fv(U.uAccent, parseColor(p.accentColor ?? p.color, wrap));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const p = props.current;
      if (!p.paused) time += dt * p.speed * 2.2;
      const k = 1 - Math.pow(0.001, dt);
      mouse.x += (mouse.tx - mouse.x) * k;
      mouse.y += (mouse.ty - mouse.y) * k;
      drive.x += (drive.tx - drive.x) * k;
      drive.y += (drive.ty - drive.y) * k;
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
      const r = wrap.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = 0.5 - (e.clientY - r.top) / r.height;
      mouse.tx = nx;
      mouse.ty = ny;
      if (props.current.enableMouseInteraction) {
        drive.tx = nx * 0.6;
        drive.ty = ny * 0.8;
      }
    };
    const onLeave = () => {
      mouse.tx = 4;
      mouse.ty = 4;
      drive.tx = 0;
      drive.ty = 0;
    };
    mouse.x = mouse.tx = 4;
    mouse.y = mouse.ty = 4;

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
    <div ref={wrapRef} className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}
