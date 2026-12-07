"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export type VoiceOrbState = "idle" | "listening" | "thinking" | "speaking";

export type VoiceOrbProps = {
  /** Estado do assistente. As transições entre estados são interpoladas. */
  state?: VoiceOrbState;
  /** Nível de áudio de 0 a 1. Sem ele, um nível plausível é simulado. */
  level?: number;
  /** Cor dos pontos. Qualquer cor CSS; "currentColor" herda a cor do texto. */
  color?: string;
  /** Lado do orbe em pixels. */
  size?: number;
  /** Quantidade de pontos na esfera. */
  density?: number;
  /** Multiplicador da velocidade de todo o movimento. 0 congela. */
  speed?: number;
  /** Limite de densidade de pixels do canvas. */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
};

const LABELS: Record<VoiceOrbState, string> = {
  idle: "Assistente de voz em repouso",
  listening: "Assistente de voz ouvindo",
  thinking: "Assistente de voz pensando",
  speaking: "Assistente de voz falando",
};

type Params = {
  breathe: number;
  noise: number;
  ring: number;
  wave: number;
  rot: number;
  audio: number;
  ringSpin: number;
};

const TARGETS: Record<VoiceOrbState, Params> = {
  idle: { breathe: 0.03, noise: 0, ring: 0, wave: 0, rot: 0.2, audio: 0, ringSpin: 0 },
  listening: { breathe: 0.012, noise: 0.24, ring: 0, wave: 0, rot: 0.14, audio: 1, ringSpin: 0 },
  thinking: { breathe: 0.01, noise: 0, ring: 1, wave: 0, rot: 0.45, audio: 0, ringSpin: 1 },
  speaking: { breathe: 0.008, noise: 0.04, ring: 0, wave: 0.1, rot: 0.16, audio: 0.7, ringSpin: 0 },
};

const KEYS = Object.keys(TARGETS.idle) as (keyof Params)[];
const BANDS = 7;
const TILT = 0.38;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

type Cloud = { n: number; y: Float32Array; phi: Float32Array; band: Float32Array; seed: Float32Array };

function buildCloud(n: number): Cloud {
  const y = new Float32Array(n);
  const phi = new Float32Array(n);
  const band = new Float32Array(n);
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const yy = 1 - ((i + 0.5) / n) * 2;
    y[i] = yy;
    phi[i] = i * GOLDEN;
    band[i] = Math.round(((yy + 1) / 2) * (BANDS - 1));
    seed[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
  }
  return { n, y, phi, band, seed };
}

function parseRgb(s: string): [number, number, number] {
  const m = s.match(/[\d.]+/g);
  if (!m || m.length < 3) return [128, 128, 128];
  return [Number(m[0]), Number(m[1]), Number(m[2])];
}

// Nível de fala simulado: sílabas (ritmo rápido) sob um envelope de frases (ritmo lento).
function fakeLevel(t: number, kind: "listening" | "speaking" | "other") {
  if (kind === "other") return 0;
  const phrase = 0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1.3);
  const syll = 0.5 + 0.5 * Math.sin(t * 7.3 + Math.sin(t * 2.1) * 2);
  const v = Math.max(0, phrase * 1.15 - 0.12) * (0.35 + 0.65 * syll);
  return Math.min(1, v);
}

export function VoiceOrb({
  state = "idle",
  level,
  color = "currentColor",
  size = 220,
  density = 900,
  speed = 1,
  maxDpr = 2,
  className,
  style,
}: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const props = useRef({ state, level, color, density, speed, maxDpr });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = { state, level, color, density, speed, maxDpr };
    redraw.current();
  });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cur: Params = { ...TARGETS[props.current.state] };
    let cloud = buildCloud(props.current.density);
    let w = 0;
    let h = 0;
    let dpr = 1;
    let t = 0;
    let rot = 0;
    let ringAngle = 0;
    let lvl = 0;
    let last = 0;
    let raf = 0;
    let visible = true;
    let rgb: [number, number, number] = [128, 128, 128];
    let colorKey = "";
    let frame = 0;

    const resolveColor = () => {
      const c = props.current.color;
      if (c !== colorKey) {
        colorKey = c;
        canvas.style.color = c === "currentColor" ? "" : c;
      }
      rgb = parseRgb(getComputedStyle(canvas).color);
    };

    const resize = () => {
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      dpr = Math.min(window.devicePixelRatio || 1, props.current.maxDpr);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      draw();
    };

    const draw = () => {
      if (!w || !h) return;
      const p = props.current;
      if (cloud.n !== Math.round(p.density)) cloud = buildCloud(Math.max(60, Math.round(p.density)));
      if (frame++ % 20 === 0) resolveColor();

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const R = Math.min(w, h) * 0.42;
      const cx = w / 2;
      const cy = h / 2;
      const dot = Math.max(0.7, (Math.min(w, h) / Math.sqrt(cloud.n)) * 0.32);
      const cosT = Math.cos(TILT);
      const sinT = Math.sin(TILT);
      const st = p.state;
      const lv = lvl;
      const [cr, cg, cb] = rgb;

      for (let i = 0; i < cloud.n; i++) {
        // latitude e longitude, interpoladas entre a esfera e os anéis
        const yb = (cloud.band[i] / (BANDS - 1)) * 2 - 1;
        const y = cloud.y[i] + (yb * 0.9 - cloud.y[i]) * cur.ring;
        const dir = cloud.band[i] % 2 === 0 ? 1 : -0.7;
        const ph = cloud.phi[i] + rot + ringAngle * dir * (0.6 + 0.12 * cloud.band[i]) * cur.ring;
        const rr = Math.sqrt(Math.max(0, 1 - y * y));
        let x = rr * Math.cos(ph);
        let z = rr * Math.sin(ph);
        let yy = y;

        // inclina a esfera para os anéis e os polos ficarem legíveis
        const y2 = yy * cosT - z * sinT;
        const z2 = yy * sinT + z * cosT;
        yy = y2;
        z = z2;

        // deslocamento radial
        let d = 1 + cur.breathe * Math.sin(t * 1.1);
        if (cur.noise > 0) {
          const n =
            Math.sin(x * 3.1 + t * 1.7) * Math.sin(yy * 2.7 - t * 1.3) +
            Math.sin(z * 3.7 + t * 2.1 + cloud.seed[i] * 2) * 0.6;
          const mic = Math.max(0, z) * 0.1 * cur.audio;
          d += cur.noise * (0.25 + lv * 1.3) * n * 0.6 + lv * mic * cur.audio;
        }
        if (cur.wave > 0) {
          const ang = Math.acos(Math.max(-1, Math.min(1, z)));
          d += cur.wave * (0.25 + lv * 1.2) * Math.sin(ang * 7 - t * 5.5) * Math.max(0.15, 1 - ang / 3.3);
        }
        if (cur.audio > 0 && st !== "listening") d += lv * 0.03 * cur.audio;

        x *= d;
        yy *= d;
        z *= d;

        const depth = (z + 1) / 2; // 0 atrás, 1 frente
        const persp = 1 / (1.9 - z * 0.55);
        const sx = cx + x * R * persp * 1.9;
        const sy = cy + yy * R * persp * 1.9;
        const a = (0.2 + 0.8 * depth) * (0.85 + 0.15 * Math.min(1, cur.noise * 4 + cur.wave * 8 + lv));
        const rad = dot * (0.45 + 0.75 * depth) * (1 + lv * 0.25 * cur.audio);
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, 6.2832);
        ctx.fill();
      }
    };

    const step = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const p = props.current;
      const sp = p.speed;
      const goal = TARGETS[p.state];
      const k = 1 - Math.exp(-dt * 3.2);
      for (const key of KEYS) cur[key] += (goal[key] - cur[key]) * k;

      t += dt * sp;
      rot += dt * sp * cur.rot;
      ringAngle += dt * sp * cur.ringSpin * 1.1;

      const kind = p.state === "listening" || p.state === "speaking" ? p.state : "other";
      const raw = p.level !== undefined ? Math.max(0, Math.min(1, p.level)) : fakeLevel(t, kind);
      lvl += (raw * (kind === "other" && p.level === undefined ? 0 : 1) - lvl) * (1 - Math.exp(-dt * 14));

      draw();
      raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (raf || reduce.matches) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    // Movimento reduzido: um quadro estático já na forma do estado atual.
    redraw.current = () => {
      if (!reduce.matches) {
        start();
        return;
      }
      const p = props.current;
      Object.assign(cur, TARGETS[p.state]);
      t = 1.3;
      ringAngle = 0.6;
      lvl = p.level ?? (p.state === "listening" ? 0.45 : p.state === "speaking" ? 0.5 : 0);
      draw();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    const onMq = () => {
      if (reduce.matches && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      redraw.current();
    };
    reduce.addEventListener("change", onMq);
    resize();
    redraw.current();

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      io.disconnect();
      reduce.removeEventListener("change", onMq);
      redraw.current = () => {};
    };
  }, []);

  return (
    <div
      role="img"
      aria-label={LABELS[state]}
      className={className}
      style={{ width: size, maxWidth: "100%", aspectRatio: "1 / 1", ...style }}
    >
      <canvas ref={canvasRef} aria-hidden="true" style={{ display: "block", width: "100%", height: "100%" }} />
    </div>
  );
}
