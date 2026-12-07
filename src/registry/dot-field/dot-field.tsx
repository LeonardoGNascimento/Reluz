"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type DotFieldProps = {
  /** Cor do fundo. */
  background?: string;
  /** Cor dos pontos em repouso. */
  color?: string;
  /** Cor dos pontos perto do ponteiro e nas ondas. */
  accent?: string;
  /** Distância entre os pontos, em px. */
  gap?: number;
  /** Raio dos pontos em repouso, em px. */
  size?: number;
  /** Raio de influência do ponteiro, em px. */
  radius?: number;
  /** Força do empurrão do ponteiro e das ondas. */
  strength?: number;
  /** Clique solta uma onda circular. */
  ripple?: boolean;
  /** O ponteiro empurra os pontos. */
  interactive?: boolean;
  /** Velocidade da respiração e das ondas. */
  speed?: number;
  /** Limite de densidade de pixels. */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

type Rgb = [number, number, number];
const LEVELS = 10;
const MAX_RIPPLES = 6;

function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function DotField({
  background = "#0b0c0e",
  color = "#4a4f57",
  accent = "#f2c879",
  gap = 22,
  size = 1.4,
  radius = 150,
  strength = 1,
  ripple = true,
  interactive = true,
  speed = 1,
  maxDpr = 2,
  className,
  style,
  children,
}: DotFieldProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Props vivem num ref: mudar um valor não reinicia a grade (exceto gap).
  const props = useRef({ background, color, accent, size, radius, strength, ripple, interactive, speed });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    props.current = { background, color, accent, size, radius, strength, ripple, interactive, speed };
    redraw.current();
  });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dpr = 1;
    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let n = 0;
    let bx = new Float32Array(0);
    let by = new Float32Array(0);
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let en = new Float32Array(0);
    let raf = 0;
    let visible = true;
    let time = 0;
    let last = performance.now();
    const pointer = { x: 0, y: 0, on: false };
    // Ondas: x, y, instante de início (tempo da animação).
    const rx = new Float32Array(MAX_RIPPLES);
    const ry = new Float32Array(MAX_RIPPLES);
    const rt = new Float32Array(MAX_RIPPLES).fill(-1e9);
    let rNext = 0;

    // Cores intermediárias entre repouso e destaque, uma por nível.
    let palette: string[] = [];
    let paletteKey = "";
    const buckets: number[][] = Array.from({ length: LEVELS }, () => []);

    const buildPalette = () => {
      const p = props.current;
      const key = p.color + p.accent;
      if (key === paletteKey) return;
      paletteKey = key;
      const a = hexToRgb(p.color);
      const b = hexToRgb(p.accent);
      palette = Array.from({ length: LEVELS }, (_, i) => {
        const t = i / (LEVELS - 1);
        return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
      });
    };

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      const g = Math.max(6, gap);
      cols = Math.floor(w / g) + 2;
      rows = Math.floor(h / g) + 2;
      n = cols * rows;
      bx = new Float32Array(n);
      by = new Float32Array(n);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      en = new Float32Array(n);
      // Grade centralizada: sobra igual dos dois lados.
      const x0 = (w - (cols - 2) * g) / 2;
      const y0 = (h - (rows - 2) * g) / 2;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          bx[k] = x0 + (i - 0.5) * g;
          by[k] = y0 + (j - 0.5) * g;
        }
      }
    };

    const step = (dt: number, animate: boolean) => {
      const p = props.current;
      const g = Math.max(6, gap);
      const R = Math.max(1, p.radius);
      const R2 = R * R;
      const str = p.strength * g * 0.9;
      const kSpring = 150;
      const damp = 11;
      const waveSpeed = 380 * p.speed;
      const waveWidth = 46;
      const breath = animate ? 1 : 0;
      const tt = time;
      const px = pointer.x;
      const py = pointer.y;
      const usePtr = p.interactive && pointer.on;
      const eUp = 1 - Math.exp(-dt * 16);
      const eDown = 1 - Math.exp(-dt * 3.2);

      for (let k = 0; k < n; k++) {
        const x = bx[k];
        const y = by[k];
        let tx = 0;
        let ty = 0;
        let te = 0;

        // Respiração: duas ondas lentas cruzadas, quase imperceptíveis.
        const b1 = Math.sin(x * 0.011 + y * 0.006 + tt * 0.7);
        const b2 = Math.cos(y * 0.013 - x * 0.004 + tt * 0.5);
        tx += b1 * 1.6 * breath;
        ty += b2 * 1.6 * breath;
        te += (b1 * b2 * 0.5 + 0.5) * 0.1 * breath;

        if (usePtr) {
          const dx = x - px;
          const dy = y - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) || 0.001;
            const f = 1 - d / R;
            const f2 = f * f;
            tx += (dx / d) * f2 * str;
            ty += (dy / d) * f2 * str;
            te += f2 * 1.2;
          }
        }

        for (let r = 0; r < MAX_RIPPLES; r++) {
          const age = tt - rt[r];
          if (age < 0 || age > 3.2) continue;
          const dx = x - rx[r];
          const dy = y - ry[r];
          const d = Math.sqrt(dx * dx + dy * dy) || 0.001;
          const delta = d - age * waveSpeed;
          const q = delta / waveWidth;
          if (q > 3 || q < -3) continue;
          // Casca da onda com cauda curta atrás; some com a idade.
          const env = Math.exp(-q * q) * Math.max(0, 1 - age / 3.2);
          const sgn = Math.cos(q * 1.8);
          const amp = env * sgn * p.strength * g * 1.1;
          tx += (dx / d) * amp;
          ty += (dy / d) * amp;
          te += env * 0.9;
        }

        // Mola amortecida até o alvo.
        const ax = (tx - ox[k]) * kSpring - vx[k] * damp;
        const ay = (ty - oy[k]) * kSpring - vy[k] * damp;
        vx[k] += ax * dt;
        vy[k] += ay * dt;
        ox[k] += vx[k] * dt;
        oy[k] += vy[k] * dt;

        const e0 = en[k];
        en[k] = e0 + (Math.min(te, 1.4) - e0) * (te > e0 ? eUp : eDown);
      }
    };

    const draw = () => {
      const p = props.current;
      buildPalette();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = p.background;
      ctx.fillRect(0, 0, w, h);

      for (let l = 0; l < LEVELS; l++) buckets[l].length = 0;
      for (let k = 0; k < n; k++) {
        // en[k] pode vir NaN/undefined num quadro em que a grade foi refeita (resize): cai no nível 0
        const e = en[k];
        const lv = e > 0 ? Math.min(LEVELS - 1, Math.round(Math.min(e, 1) * (LEVELS - 1))) : 0;
        buckets[lv].push(k);
      }
      const TAU = Math.PI * 2;
      for (let l = 0; l < LEVELS; l++) {
        const list = buckets[l];
        if (!list.length) continue;
        ctx.fillStyle = palette[l];
        ctx.beginPath();
        for (let m = 0; m < list.length; m++) {
          const k = list[m];
          const e = en[k];
          const r = p.size * (1 + Math.min(e, 1.4) * 1.9);
          const x = bx[k] + ox[k];
          const y = by[k] + oy[k];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      time += dt * props.current.speed;
      step(dt, true);
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced.matches || !visible) {
        // Grade estática: sem deslocamento, sem energia.
        ox.fill(0);
        oy.fill(0);
        en.fill(0);
        draw();
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    redraw.current = () => {
      if (reduced.matches || !visible) {
        en.fill(0);
        draw();
      }
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.offsetWidth ? r.width / canvas.offsetWidth : 1;
      const sy = canvas.offsetHeight ? r.height / canvas.offsetHeight : 1;
      pointer.x = (e.clientX - r.left) / sx;
      pointer.y = (e.clientY - r.top) / sy;
    };
    const onMove = (e: PointerEvent) => {
      local(e);
      pointer.on = true;
    };
    const onLeave = () => {
      pointer.on = false;
    };
    const onDown = (e: PointerEvent) => {
      local(e);
      pointer.on = e.pointerType === "mouse";
      if (!props.current.ripple || reduced.matches) return;
      rx[rNext] = pointer.x;
      ry[rNext] = pointer.y;
      rt[rNext] = time;
      rNext = (rNext + 1) % MAX_RIPPLES;
    };

    let ready = false;
    const ro = new ResizeObserver(() => {
      build();
      if (ready && (reduced.matches || !visible)) draw();
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    ro.observe(wrap);
    io.observe(wrap);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    wrap.addEventListener("pointerdown", onDown);
    reduced.addEventListener("change", start);
    build();
    ready = true;
    start();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("pointerdown", onDown);
      reduced.removeEventListener("change", start);
      redraw.current = () => {};
    };
  }, [gap, maxDpr]);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: "relative", overflow: "hidden", background, touchAction: "pan-y", ...style }}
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
