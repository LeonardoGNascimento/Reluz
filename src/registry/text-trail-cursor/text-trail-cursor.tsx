"use client";

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

export type TextTrailCursorProps = {
  /** Caracteres da cadeia que segue o cursor, um por elo. */
  text?: string;
  /** Rigidez da mola do primeiro caractere (0.15 = padrão). Os seguintes ficam cada vez mais moles. */
  springStrength?: number;
  /** Deslocamento horizontal da cadeia em relação ao cursor, em px. */
  offsetX?: number;
  /** Deslocamento vertical da cadeia em relação ao cursor, em px. */
  offsetY?: number;
  /** Distância horizontal entre os caracteres quando a cadeia está parada, em px. */
  spacing?: number;
  /** Tamanho da fonte dos caracteres, em px. */
  fontSize?: number;
  /** Cor dos caracteres. Qualquer cor CSS; "currentColor" herda a cor do texto. */
  color?: string;
  /** Escreve os caracteres em caixa alta. */
  uppercase?: boolean;
  /** Onde o ponteiro é escutado: só no container ou na página inteira. */
  scope?: "container" | "window";
  className?: string;
  style?: CSSProperties;
  /** Conteúdo do container (o efeito fica por cima, sem capturar cliques). */
  children?: ReactNode;
};

// Mola por elo, em unidades de segundo: aceleração = k·(alvo − pos) − c·vel.
// O elo 0 persegue o ponteiro; os demais também o perseguem, porém mais moles e
// mais amortecidos, o que faz a cadeia se esticar em curva atrás do cursor.
const BASE_STIFFNESS = 200; // com springStrength = 0.15
const STIFFNESS_FALLOFF = 0.9; // multiplicador de rigidez a cada elo
const BASE_DAMPING = 20;
const DAMPING_STEP = 0.8;
const REF_STRENGTH = 0.15;
const SUBSTEP = 1 / 240;

type Sim = {
  x: number[];
  y: number[];
  vx: number[];
  vy: number[];
  tx: number;
  ty: number;
  shown: boolean;
  raf: number;
  last: number;
};

export function TextTrailCursor({
  text = "RASTRO ELÁSTICO",
  springStrength = REF_STRENGTH,
  offsetX = 15,
  offsetY = 15,
  spacing = 12,
  fontSize = 12,
  color = "currentColor",
  uppercase = true,
  scope = "container",
  className,
  style,
  children,
}: TextTrailCursorProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const chars = useMemo(() => Array.from(text), [text]);
  const count = chars.length;

  const cfg = useRef({ springStrength, offsetX, offsetY, spacing });
  useEffect(() => {
    cfg.current = { springStrength, offsetX, offsetY, spacing };
  }, [springStrength, offsetX, offsetY, spacing]);

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer || count === 0) return;
    const spans = Array.from(layer.children) as HTMLElement[];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sim: Sim = {
      x: new Array<number>(count).fill(0),
      y: new Array<number>(count).fill(0),
      vx: new Array<number>(count).fill(0),
      vy: new Array<number>(count).fill(0),
      tx: 0,
      ty: 0,
      shown: false,
      raf: 0,
      last: 0,
    };

    const paint = () => {
      const { offsetX: ox, offsetY: oy, spacing: sp } = cfg.current;
      for (let i = 0; i < count; i++) {
        spans[i].style.transform = `translate3d(${(sim.x[i] + ox + i * sp).toFixed(2)}px,${(sim.y[i] + oy).toFixed(2)}px,0)`;
      }
    };

    const frame = (now: number) => {
      sim.raf = 0;
      const dt = Math.min((now - sim.last) / 1000, 0.05);
      sim.last = now;
      const scale = Math.max(cfg.current.springStrength, 0.001) / REF_STRENGTH;
      const damp = Math.sqrt(scale);
      const n = Math.max(1, Math.ceil(dt / SUBSTEP));
      const h = dt / n;
      for (let s = 0; s < n; s++) {
        for (let i = 0; i < count; i++) {
          const k = BASE_STIFFNESS * scale * STIFFNESS_FALLOFF ** i;
          const c = (BASE_DAMPING + DAMPING_STEP * i) * damp;
          sim.vx[i] += (k * (sim.tx - sim.x[i]) - c * sim.vx[i]) * h;
          sim.vy[i] += (k * (sim.ty - sim.y[i]) - c * sim.vy[i]) * h;
          sim.x[i] += sim.vx[i] * h;
          sim.y[i] += sim.vy[i] * h;
        }
      }
      let moving = false;
      for (let i = 0; i < count; i++) {
        if (
          Math.abs(sim.tx - sim.x[i]) > 0.02 || Math.abs(sim.ty - sim.y[i]) > 0.02 ||
          Math.abs(sim.vx[i]) > 0.05 || Math.abs(sim.vy[i]) > 0.05
        ) {
          moving = true;
          break;
        }
      }
      if (!moving) {
        sim.x.fill(sim.tx);
        sim.y.fill(sim.ty);
        sim.vx.fill(0);
        sim.vy.fill(0);
      }
      paint();
      if (moving) sim.raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (sim.raf) return;
      sim.last = performance.now();
      sim.raf = requestAnimationFrame(frame);
    };

    const show = (on: boolean) => {
      sim.shown = on;
      layer.style.opacity = on ? "1" : "0";
    };

    const onMove = (e: Event) => {
      const pe = e as PointerEvent;
      if (scope === "window") {
        sim.tx = pe.clientX;
        sim.ty = pe.clientY;
      } else {
        const r = root.getBoundingClientRect();
        // coordenada de layout: divide pela escala de um ancestral com transform
        sim.tx = (pe.clientX - r.left) / (root.offsetWidth ? r.width / root.offsetWidth : 1);
        sim.ty = (pe.clientY - r.top) / (root.offsetHeight ? r.height / root.offsetHeight : 1);
      }
      if (!sim.shown) {
        // primeira entrada: a cadeia aparece já no cursor, sem voar de um canto
        sim.x.fill(sim.tx);
        sim.y.fill(sim.ty);
        sim.vx.fill(0);
        sim.vy.fill(0);
        paint();
        show(true);
        return;
      }
      if (reduce.matches) {
        sim.x.fill(sim.tx);
        sim.y.fill(sim.ty);
        paint();
        return;
      }
      kick();
    };
    const onLeave = () => show(false);

    const target: HTMLElement | Window = scope === "window" ? window : root;
    const leaveTarget: HTMLElement | Document = scope === "window" ? document.documentElement : root;
    target.addEventListener("pointermove", onMove, { passive: true });
    leaveTarget.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(sim.raf);
      sim.raf = 0;
      target.removeEventListener("pointermove", onMove);
      leaveTarget.removeEventListener("pointerleave", onLeave);
    };
  }, [count, scope]);

  return (
    <div ref={rootRef} className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      {children}
      <div
        ref={layerRef}
        aria-hidden="true"
        style={{
          position: scope === "window" ? "fixed" : "absolute",
          inset: 0,
          zIndex: scope === "window" ? 9999 : 10,
          pointerEvents: "none",
          opacity: 0,
          transition: "opacity 0.2s ease-out",
          color,
          fontSize,
          fontWeight: 700,
          lineHeight: "16px",
          letterSpacing: "-0.025em",
          textTransform: uppercase ? "uppercase" : "none",
        }}
      >
        {chars.map((ch, i) => (
          <span key={i} style={{ position: "absolute", left: 0, top: 0, whiteSpace: "pre", willChange: "transform" }}>
            {ch}
          </span>
        ))}
      </div>
    </div>
  );
}
