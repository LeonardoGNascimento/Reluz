"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type LatticeStatus = "working" | "done" | "error";

export type LatticePattern = {
  /** Atraso por célula, em unidades de passo, lido linha a linha. null deixa um buraco. */
  cells: (number | null)[];
  /** Duração do ciclo em unidades de passo. Padrão: maior atraso + 1. */
  loop?: number;
  /** Multiplicador da unidade de passo. Padrão 1. */
  scale?: number;
  /** Parcela do ciclo em que a célula fica acesa: 0.25, 0.35, 0.45 ou 0.62. */
  lit?: 0.25 | 0.35 | 0.45 | 0.62;
};

export type LatticeLoaderProps = {
  label?: string;
  doneLabel?: string;
  errorLabel?: string;
  status?: LatticeStatus;
  pattern?: string | LatticePattern;
  grid?: 3 | 4;
  shape?: "square" | "round";
  color?: string;
  doneColor?: string;
  errorColor?: string;
  cellSize?: number;
  gap?: number;
  fontSize?: number;
  step?: number;
  idleOpacity?: number;
  glow?: boolean;
  glowColor?: string;
  showTimer?: boolean;
  elapsed?: number;
  className?: string;
  style?: CSSProperties;
};

const N = null;
const PATTERNS: Record<3 | 4, Record<string, LatticePattern>> = {
  3: {
    orbit: { cells: [0, 1, 2, 7, N, 3, 6, 5, 4], loop: 8, scale: 1.2 },
    arrow: { cells: [0, 1, 2, 1, 2, 3, 2, 3, 4], loop: 5, scale: 1.6, lit: 0.45 },
    dots: { cells: [0, 5, 2, 7, 3, 6, 4, 1, 8], loop: 9, scale: 1.1, lit: 0.35 },
    ripple: { cells: [2, 1, 2, 1, 0, 1, 2, 1, 2], loop: 4, scale: 1.8, lit: 0.45 },
    snake: { cells: [0, 1, 2, 5, 4, 3, 6, 7, 8], loop: 9, scale: 1.1, lit: 0.35 },
    spiral: { cells: [0, 1, 2, 7, 8, 3, 6, 5, 4], loop: 9, scale: 1.1, lit: 0.35 },
  },
  4: {
    sweep: { cells: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3], loop: 5, scale: 1.4, lit: 0.45 },
    spin: { cells: [0, 1, 2, 3, 11, N, N, 4, 10, N, N, 5, 9, 8, 7, 6], loop: 12, scale: 1, lit: 0.35 },
    rain: { cells: [0, 2, 1, 3, 1, 3, 2, 0, 2, 0, 3, 1, 3, 1, 0, 2], loop: 6, scale: 1.2, lit: 0.35 },
    pulse: { cells: [2, 1, 1, 2, 1, 0, 0, 1, 1, 0, 0, 1, 2, 1, 1, 2], loop: 4, scale: 1.8, lit: 0.45 },
    orbit: { cells: [0, 1, 2, 3, 11, 12, 13, 4, 10, 15, 14, 5, 9, 8, 7, 6], loop: 16, scale: 0.75, lit: 0.25 },
    snake: { cells: [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12], loop: 16, scale: 0.75, lit: 0.25 },
  },
};

// Marcação e cruz: índices acesos (linha a linha).
const CHECK: Record<3 | 4, number[]> = { 3: [2, 3, 5, 7], 4: [8, 13, 10, 7] };
const CROSS: Record<3 | 4, number[]> = { 3: [0, 2, 4, 6, 8], 4: [0, 3, 5, 6, 9, 10, 12, 15] };

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";

const CSS = `
@keyframes reluz-lattice-62 { 0%, 100% { opacity: var(--ll-idle); } 18%, 42% { opacity: var(--ll-peak); } 62% { opacity: var(--ll-idle); } }
@keyframes reluz-lattice-45 { 0%, 100% { opacity: var(--ll-idle); } 13%, 31% { opacity: var(--ll-peak); } 45% { opacity: var(--ll-idle); } }
@keyframes reluz-lattice-35 { 0%, 100% { opacity: var(--ll-idle); } 10%, 24% { opacity: var(--ll-peak); } 35% { opacity: var(--ll-idle); } }
@keyframes reluz-lattice-25 { 0%, 100% { opacity: var(--ll-idle); } 7%, 17% { opacity: var(--ll-peak); } 25% { opacity: var(--ll-idle); } }
.reluz-ll-cell { width: var(--ll-cell); height: var(--ll-cell); background: var(--ll-color); border-radius: max(1px, calc(var(--ll-cell) * 0.25)); opacity: var(--ll-idle); }
.reluz-ll[data-shape="round"] .reluz-ll-cell { border-radius: 9999px; }
.reluz-ll-run { grid-area: 1 / 1; display: grid; grid-template-columns: repeat(var(--ll-n), var(--ll-cell)); gap: var(--ll-gap); transition: opacity 200ms ease; }
.reluz-ll-run > .reluz-ll-cell[data-anim] { animation-duration: var(--ll-cycle); animation-iteration-count: infinite; animation-timing-function: ${EASE_IN_OUT}; }
.reluz-ll[data-glow] .reluz-ll-run > .reluz-ll-cell[data-anim] { box-shadow: 0 0 calc(var(--ll-cell) * 1.2) calc(var(--ll-cell) * 0.12) var(--ll-glow); }
.reluz-ll[data-status="done"] .reluz-ll-run, .reluz-ll[data-status="error"] .reluz-ll-run { opacity: 0; }
.reluz-ll[data-status="done"] .reluz-ll-run > .reluz-ll-cell, .reluz-ll[data-status="error"] .reluz-ll-run > .reluz-ll-cell { animation-play-state: paused; }
.reluz-ll-mark { grid-area: 1 / 1; display: grid; grid-template-columns: repeat(var(--ll-n), var(--ll-cell)); gap: var(--ll-gap); transform-origin: center; opacity: 0; transform: scale(0.9); transition: opacity 160ms ${EASE_OUT}, transform 160ms ${EASE_OUT}; }
.reluz-ll[data-status="done"] .reluz-ll-mark, .reluz-ll[data-status="error"] .reluz-ll-mark { opacity: 1; transform: none; transition: opacity 200ms ease, transform 200ms ${EASE_OUT}; }
.reluz-ll-mark > .reluz-ll-cell { transition: opacity 200ms ease, background-color 200ms ease; }
.reluz-ll-mark > .reluz-ll-cell[data-on] { background: var(--ll-mark); opacity: var(--ll-peak); }
.reluz-ll[data-glow] .reluz-ll-mark > .reluz-ll-cell[data-on] { box-shadow: 0 0 calc(var(--ll-cell) * 1.2) calc(var(--ll-cell) * 0.12) var(--ll-mark-glow); }
.reluz-ll-text { position: absolute; top: 0; left: 0; white-space: nowrap; opacity: 0; filter: blur(2px); transition: opacity 200ms ease, filter 200ms ease; }
.reluz-ll-text[data-active] { position: static; opacity: 1; filter: blur(0); }
@media (prefers-reduced-motion: reduce) {
  .reluz-ll-run { --ll-peak: 0.7; }
  .reluz-ll-run > .reluz-ll-cell[data-anim] { animation-delay: 0ms !important; animation-duration: 1400ms !important; }
  .reluz-ll-mark { transform: none !important; }
  .reluz-ll-text { filter: none !important; }
}
`;

function formatTime(s: number) {
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${(s % 60).toFixed(1)}s`;
}

/** Indicador de que um agente está pensando: grade de pontos com padrões que correm e o tempo ao lado. */
export function LatticeLoader({
  label = "Pensando",
  doneLabel = "Pronto em",
  errorLabel = "Falhou após",
  status = "working",
  pattern = "orbit",
  grid = 3,
  shape = "round",
  color = "currentColor",
  doneColor = "#22c55e",
  errorColor = "#ef4444",
  cellSize = 6,
  gap = 2,
  fontSize = 14,
  step = 90,
  idleOpacity = 0.15,
  glow = false,
  glowColor = "",
  showTimer = true,
  elapsed,
  className,
  style,
}: LatticeLoaderProps) {
  const [seconds, setSeconds] = useState(0);
  const controlled = elapsed !== undefined;
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (controlled || status !== "working") return;
    const base = seconds;
    startRef.current = performance.now();
    const id = setInterval(() => {
      setSeconds(base + (performance.now() - (startRef.current ?? 0)) / 1000);
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled, status]);

  const time = controlled ? elapsed : seconds;
  const set = PATTERNS[grid];
  const def: LatticePattern =
    typeof pattern === "string" ? (set[pattern] ?? Object.values(set)[0]) : pattern;
  const total = grid * grid;
  const delays = Array.from({ length: total }, (_, i) => def.cells[i] ?? null);
  const maxDelay = Math.max(0, ...delays.map((d) => d ?? 0));
  const loop = def.loop ?? maxDelay + 1;
  const unit = step * (def.scale ?? 1);
  const lit = def.lit ?? 0.62;
  const keyframes = `reluz-lattice-${Math.round(lit * 100)}`;
  const markOn = new Set((status === "error" ? CROSS : CHECK)[grid]);
  const activeLabel = status === "done" ? doneLabel : status === "error" ? errorLabel : label;
  const markColor = status === "error" ? errorColor : doneColor;

  const vars = {
    "--ll-n": grid,
    "--ll-cell": `${cellSize}px`,
    "--ll-gap": `${gap}px`,
    "--ll-font": `${fontSize}px`,
    "--ll-color": color,
    "--ll-mark": markColor,
    "--ll-idle": idleOpacity,
    "--ll-glow": glowColor || color,
    "--ll-mark-glow": glowColor || markColor,
    "--ll-cycle": `${Math.round(loop * unit)}ms`,
    "--ll-peak": 1,
    display: "inline-flex",
    alignItems: "center",
    lineHeight: 1,
    gap: `calc(var(--ll-font) * 0.625)`,
    fontSize: "var(--ll-font)",
    ...style,
  } as CSSProperties;

  return (
    <span
      role="status"
      className={`reluz-ll${className ? ` ${className}` : ""}`}
      data-status={status}
      data-shape={shape}
      data-glow={glow ? "" : undefined}
      style={vars}
    >
      <style>{CSS}</style>
        <span style={{ display: "grid", flexShrink: 0 }} aria-hidden="true" className="reluz-ll-wrap">
          <span className="reluz-ll-run">
            {delays.map((d, i) =>
              d === null ? (
                <span key={i} className="reluz-ll-cell" style={{ opacity: idleOpacity * 0.47 }} />
              ) : (
                <span
                  key={i}
                  className="reluz-ll-cell"
                  data-anim=""
                  style={{ animationName: keyframes, animationDelay: `${Math.round(d * unit)}ms` }}
                />
              ),
            )}
          </span>
          <span className="reluz-ll-mark">
            {delays.map((_, i) => (
              <span key={i} className="reluz-ll-cell" data-on={markOn.has(i) ? "" : undefined} />
            ))}
          </span>
        </span>
        <span style={{ position: "relative", display: "inline-block", fontWeight: 500 }} aria-hidden="true">
          {[label, doneLabel, errorLabel].map((t, i) => {
            const active = t === activeLabel && (i === (status === "working" ? 0 : status === "done" ? 1 : 2));
            return (
              <span key={i} className="reluz-ll-text" data-active={active ? "" : undefined}>
                {t}
              </span>
            );
          })}
        </span>
        {showTimer && (
          <span
            aria-hidden="true"
            style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontVariantNumeric: "tabular-nums", opacity: 0.6, fontSize: "calc(var(--ll-font) * 0.875)" }}
          >
            {formatTime(time)}
          </span>
        )}
        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
          {status === "working" ? `${label}, em andamento` : `${activeLabel} ${formatTime(time)}`}
        </span>
    </span>
  );
}
