"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export type ThoughtLineProps = {
  /** A linha em andamento. Ela respira e é o texto falado. */
  label?: string;
  /** A linha acomodada. Vazio dá "Pensou por", ou "Pensamento concluído" sem o timer. */
  doneLabel?: string;
  /** Envolve qualquer uma das strings, para um lustro ou um link. Somente conteúdo inline. */
  renderLabel?: (text: string, working: boolean) => ReactNode;
  /** A marca que respira e esmaece. */
  glyph?: "sparkle" | "dot" | "none" | ReactNode;
  /** O rastro sob a linha. O último passo é o atual, os anteriores ganham marca. */
  steps?: string[];
  /** A linha vira um alternador para o rastro, com um chevron. */
  collapsible?: boolean;
  /** Dobra o rastro na linha quando ele se acomoda. */
  collapseOnSettle?: boolean;
  /** A tinta da linha e do rastro. */
  color?: string;
  /** Só o glifo. Vazio segue a tinta. */
  glyphColor?: string;
  /** Tamanho da fonte em px. Tudo escala em em. */
  fontSize?: number;
  /** Uma respiração, para cima e para baixo, em segundos. */
  breathPeriod?: number;
  /** Quanto o glifo esmaece no vale. 0 é sem respiração. */
  breathDepth?: number;
  /** Uma faixa de tinta varre o rótulo em andamento. */
  shimmer?: boolean;
  /** Uma varredura, em segundos. */
  shimmerDuration?: number;
  /** O acorde de acomodação, em ms. */
  settleDuration?: number;
  /** Desfoque na junção da fusão, em px. */
  settleBlur?: number;
  /** Em andamento ou acomodado. True de novo inicia um novo relógio. */
  working?: boolean;
  /** Segundos após os quais a linha se acomoda sozinha. 0 espera por working. */
  settleAfter?: number;
  /** Segundos controlados. O relógio interno nunca roda. */
  elapsed?: number;
  /** O relógio ao vivo que congela na frase. */
  showTimer?: boolean;
  /** Uma vez por acomodação, com o tempo congelado. */
  onSettle?: (seconds: number) => void;
  className?: string;
  style?: CSSProperties;
};

const SNAP = "cubic-bezier(0.23,1,0.32,1)";
const FOLD = "cubic-bezier(0.77,0,0.175,1)";

function formatTime(s: number) {
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${(s - m * 60).toFixed(1)}s`;
}

function Sparkle() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M14.5 3c.6 3.7 2.3 5.4 6 6-3.7.6-5.4 2.3-6 6-.6-3.7-2.3-5.4-6-6 3.7-.6 5.4-2.3 6-6Z" />
      <path d="M6.5 14.5c.4 2.2 1.3 3.1 3.5 3.5-2.2.4-3.1 1.3-3.5 3.5-.4-2.2-1.3-3.1-3.5-3.5 2.2-.4 3.1-1.3 3.5-3.5Z" />
    </svg>
  );
}

function Dot() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="12" r="4.5" />
    </svg>
  );
}

export function ThoughtLine({
  label = "Pensando…",
  doneLabel = "",
  renderLabel,
  glyph = "sparkle",
  steps = [],
  collapsible = true,
  collapseOnSettle = true,
  color = "currentColor",
  glyphColor = "",
  fontSize = 16,
  breathPeriod = 1.6,
  breathDepth = 0.45,
  shimmer = true,
  shimmerDuration = 1.8,
  settleDuration = 350,
  settleBlur = 2,
  working = true,
  settleAfter = 0,
  elapsed,
  showTimer = true,
  onSettle,
  className,
  style,
}: ThoughtLineProps) {
  const uid = useId();
  const [auto, setAuto] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [prevWorking, setPrevWorking] = useState(working);
  const overTime = elapsed !== undefined && settleAfter > 0 && elapsed >= settleAfter;
  const isWorking = working && !auto && !overTime;
  const [prevActive, setPrevActive] = useState(isWorking);
  const [open, setOpen] = useState(isWorking);

  // Estado derivado durante o render (padrão do React): novo ciclo zera relógio e reabre o rastro.
  if (prevWorking !== working) {
    setPrevWorking(working);
    if (working) {
      setAuto(false);
      setSeconds(0);
    }
  }
  if (prevActive !== isWorking) {
    setPrevActive(isWorking);
    setOpen(isWorking ? true : !collapseOnSettle);
  }

  const shown = elapsed ?? seconds;
  const shownRef = useRef(shown);
  const settleAfterRef = useRef(settleAfter);
  const onSettleRef = useRef(onSettle);
  useEffect(() => {
    shownRef.current = shown;
    settleAfterRef.current = settleAfter;
    onSettleRef.current = onSettle;
  });

  // Relógio interno: só roda em andamento e sem `elapsed`.
  const controlled = elapsed !== undefined;
  useEffect(() => {
    if (!isWorking || controlled) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const s = (performance.now() - start) / 1000;
      setSeconds(s);
      shownRef.current = s;
      const limit = settleAfterRef.current;
      if (limit > 0 && s >= limit) setAuto(true);
    }, 100);
    return () => window.clearInterval(id);
  }, [isWorking, controlled]);

  // onSettle: uma vez por acomodação.
  const wasWorking = useRef(isWorking);
  useEffect(() => {
    if (wasWorking.current && !isWorking) onSettleRef.current?.(shownRef.current);
    wasWorking.current = isWorking;
  }, [isWorking]);

  // Respiração do glifo (e do rótulo quando não há cintilação).
  const glyphRef = useRef<HTMLSpanElement>(null);
  const workRef = useRef<HTMLSpanElement>(null);
  const valley = 1 - Math.min(Math.max(breathDepth, 0), 1);
  useEffect(() => {
    const g = glyphRef.current;
    const w = workRef.current;
    if (!g) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rest = breathDepth > 0 ? valley : 1;
    if (!isWorking || reduce || breathDepth <= 0) {
      g.style.opacity = String(isWorking ? 1 : rest);
      if (w && isWorking) w.style.opacity = "1";
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const phase = ((now - t0) / 1000 / breathPeriod) * Math.PI * 2;
      const o = 1 - breathDepth * ((1 + Math.cos(phase)) / 2);
      g.style.opacity = o.toFixed(3);
      if (w && !shimmer) w.style.opacity = o.toFixed(3);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isWorking, breathPeriod, breathDepth, shimmer, valley]);

  // O timer desliza para colar na frase acomodada (as duas frases dividem a mesma célula).
  const doneRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);
  const measure = useCallback(() => {
    const a = workRef.current?.offsetWidth ?? 0;
    const b = doneRef.current?.offsetWidth ?? 0;
    setShift(b - a);
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (workRef.current) ro.observe(workRef.current);
    if (doneRef.current) ro.observe(doneRef.current);
    return () => ro.disconnect();
  }, [measure, label, doneLabel, showTimer, fontSize]);

  const doneText = doneLabel || (showTimer ? "Pensou por" : "Pensamento concluído");
  const wrap = (text: string, w: boolean) => (renderLabel ? renderLabel(text, w) : text);
  const hasSteps = steps.length > 0;
  const toggle = collapsible && hasSteps;
  const expanded = hasSteps && (collapsible ? open : true);
  const traceId = `${uid}-trace`;

  const vars = {
    "--tl-font": `${fontSize}px`,
    "--tl-color": color,
    "--tl-glyph": glyphColor || "currentColor",
    "--tl-settle": `${settleDuration}ms`,
    "--tl-blur": `${settleBlur}px`,
    "--tl-shimmer": `${shimmerDuration}s`,
    "--tl-breath": `${breathPeriod}s`,
    "--tl-valley": valley,
    ...(color !== "currentColor" ? { color } : null),
    fontSize: "var(--tl-font)",
    ...style,
  } as CSSProperties;

  const layer = (active: boolean): CSSProperties => ({
    gridArea: "1 / 1",
    width: "max-content",
    opacity: active ? 1 : 0,
    filter: active ? "blur(0)" : "blur(var(--tl-blur))",
    transition: `opacity var(--tl-settle) ${SNAP}, filter var(--tl-settle) ${SNAP}`,
  });

  const glyphNode =
    glyph === "none" ? null : glyph === "dot" ? <Dot /> : glyph === "sparkle" ? <Sparkle /> : glyph;

  const lineContent = (
    <>
      {glyphNode && (
        <span
          ref={glyphRef}
          aria-hidden="true"
          style={{
            display: "inline-flex",
            flex: "none",
            width: "1.1em",
            height: "1.1em",
            marginRight: "0.2em",
            color: "var(--tl-glyph)",
            transition: isWorking ? "none" : "opacity var(--tl-settle) ease",
          }}
          className="[&>svg]:block [&>svg]:h-full [&>svg]:w-full"
        >
          {glyphNode}
        </span>
      )}
      <span aria-hidden="true" style={{ display: "inline-grid" }}>
        <span ref={workRef} style={layer(isWorking)}>
          <span
            data-shimmer={shimmer && isWorking ? "" : undefined}
            className="thought-line-label inline-block"
          >
            {wrap(label, true)}
          </span>
        </span>
        <span ref={doneRef} style={layer(!isWorking)}>
          {wrap(doneText, false)}
        </span>
      </span>
      {showTimer && (
        <span
          aria-hidden="true"
          style={{
            fontVariantNumeric: "tabular-nums",
            opacity: 1,
            transform: `translateX(${isWorking ? 0 : shift}px)`,
            transition: `opacity var(--tl-settle) ease, transform var(--tl-settle) ${FOLD}`,
          }}
        >
          {formatTime(shown)}
        </span>
      )}
      {toggle && (
        <span
          aria-hidden="true"
          style={{
            display: "inline-flex",
            marginLeft: "0.1em",
            opacity: 0.55,
            transform: open ? "rotate(180deg)" : "none",
            transition: `transform 200ms ${SNAP}`,
          }}
        >
          <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 10l5 5 5-5" />
          </svg>
        </span>
      )}
      <span className="sr-only" role="status">
        {isWorking ? label : `${doneText}${showTimer ? ` ${formatTime(shown)}` : ""}`}
      </span>
    </>
  );

  const lineStyle: CSSProperties = {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.3em",
    margin: 0,
    padding: 0,
    border: 0,
    background: "none",
    color: "inherit",
    font: "inherit",
    textAlign: "left",
    whiteSpace: "nowrap",
  };

  return (
    <div
      className={className}
      data-working={isWorking ? "" : undefined}
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "flex-start",
        lineHeight: 1.2,
        fontWeight: 500,
        fontFamily: "inherit",
        ...vars,
      }}
    >
      <style>{`
@keyframes thought-line-shimmer { to { background-position: -125% 0; } }
@keyframes thought-line-in { from { opacity: 0; transform: translateY(0.3em); } to { opacity: 1; transform: none; } }
@keyframes thought-line-pulse { 0%,100% { opacity: var(--tl-valley); } 50% { opacity: 1; } }
[data-working] .thought-line-label[data-shimmer] {
  background-image: linear-gradient(100deg, color-mix(in srgb, var(--tl-color) 50%, transparent) 30%, var(--tl-color) 50%, color-mix(in srgb, var(--tl-color) 50%, transparent) 70%);
  background-size: 250% 100%; background-position: 125% 0;
  -webkit-background-clip: text; background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: thought-line-shimmer var(--tl-shimmer) linear infinite;
}
.thought-line-step { animation: thought-line-in 300ms ${SNAP} both; }
.thought-line-dot { animation: thought-line-pulse var(--tl-breath) ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  [data-working] .thought-line-label[data-shimmer] { animation: none; background-image: none; -webkit-text-fill-color: currentColor; }
  .thought-line-step, .thought-line-dot { animation: none; }
}
`}</style>
      {toggle ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={traceId}
          style={{ ...lineStyle, cursor: "pointer", WebkitTapHighlightColor: "transparent" }}
          className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          {lineContent}
        </button>
      ) : (
        <div style={lineStyle}>{lineContent}</div>
      )}
      {hasSteps && (
        <div
          id={traceId}
          style={{
            display: "grid",
            gridTemplateRows: expanded ? "1fr" : "0fr",
            transition: `grid-template-rows var(--tl-settle) ${FOLD}`,
          }}
        >
          <div style={{ overflow: "hidden", minHeight: 0 }}>
            <ol
              style={{ margin: 0, padding: "0.45em 0 0 1.6em", listStyle: "none", display: "grid", gap: "0.3em" }}
              aria-label="Rastro do raciocínio"
            >
              {steps.map((step, i) => {
                const current = isWorking && i === steps.length - 1;
                return (
                  <li
                    key={`${i}-${step}`}
                    className="thought-line-step"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5em",
                      fontSize: "0.875em",
                      fontWeight: 400,
                      opacity: current ? 1 : 0.6,
                      transition: `opacity var(--tl-settle) ease`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={current ? "thought-line-dot" : undefined}
                      style={{ display: "inline-flex", flex: "none", width: "0.9em", height: "0.9em", color: "var(--tl-glyph)" }}
                    >
                      {current ? (
                        <svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">
                          <circle cx="12" cy="12" r="3.5" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      )}
                    </span>
                    <span>{step}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
