"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type ReasoningTraceProps = {
  /** Passos do raciocínio, na ordem em que aparecem. */
  steps?: string[];
  /** Tempo de cada passo, em milissegundos. */
  stepDuration?: number;
  /** Título enquanto pensa. */
  title?: string;
  /** Título ao terminar. Texto com {s} (segundos) ou função. */
  doneTitle?: string | ((seconds: number) => string);
  /** Recolhe a lista de passos quando termina. */
  collapseOnDone?: boolean;
  /** Se a lista começa aberta. */
  defaultOpen?: boolean;
  /** Chamado uma vez quando o último passo conclui, com os segundos totais. */
  onDone?: (seconds: number) => void;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_STEPS = [
  "Lendo a pergunta e separando o que foi pedido",
  "Procurando os trechos relevantes nos documentos",
  "Comparando duas formas de resolver",
  "Conferindo os números antes de responder",
  "Montando a resposta final",
];

const APPEAR_MS = 240; // o passo nasce pendente e vira "em andamento" logo depois

function fmt(ms: number) {
  return (ms / 1000).toFixed(1).replace(".", ",");
}

function StepIcon({ status, still }: { status: "pending" | "active" | "done"; still: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className="shrink-0">
      {status === "pending" && (
        <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" strokeDasharray="2.2 2.2" />
      )}
      {status === "active" && (
        <>
          <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
          <motion.path
            d="M8 2.75a5.25 5.25 0 0 1 5.25 5.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{ originX: "8px", originY: "8px" }}
            animate={still ? undefined : { rotate: 360 }}
            transition={{ duration: 0.9, ease: "linear", repeat: Infinity }}
          />
        </>
      )}
      {status === "done" && (
        <>
          <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
          <motion.path
            d="M5.6 8.2l1.7 1.7 3.2-3.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={still ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          />
        </>
      )}
    </svg>
  );
}

export function ReasoningTrace({
  steps = DEFAULT_STEPS,
  stepDuration = 1200,
  title = "Pensando",
  doneTitle = "Pensou por {s} s",
  collapseOnDone = true,
  defaultOpen = true,
  onDone,
  className,
  style,
}: ReasoningTraceProps) {
  const reduce = useReducedMotion() ?? false;
  const panelId = useId();
  const [elapsed, setElapsed] = useState(0);
  const [doneMs, setDoneMs] = useState<number | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  const total = steps.length * stepDuration;
  const done = doneMs !== null;

  useEffect(() => {
    const t0 = performance.now();
    let finished = false;
    const id = window.setInterval(() => {
      const e = performance.now() - t0;
      if (e >= total) {
        window.clearInterval(id);
        if (finished) return;
        finished = true;
        setElapsed(total);
        setDoneMs(total);
        onDoneRef.current?.(Math.max(1, Math.round(total / 1000)));
      } else {
        setElapsed(e);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [total]);

  // Recolhe uma vez, quando termina.
  const collapsedRef = useRef(false);
  useEffect(() => {
    if (done && collapseOnDone && !collapsedRef.current) {
      collapsedRef.current = true;
      setOpen(false);
    }
  }, [done, collapseOnDone]);

  const seconds = Math.max(1, Math.round((doneMs ?? 0) / 1000));
  const finalTitle = typeof doneTitle === "function" ? doneTitle(seconds) : doneTitle.replace("{s}", String(seconds));
  const shown = done ? steps.length : Math.min(steps.length, Math.floor(elapsed / stepDuration) + 1);

  const status = (i: number): "pending" | "active" | "done" => {
    if (done || i < shown - 1) return "done";
    return elapsed - i * stepDuration < APPEAR_MS ? "pending" : "active";
  };

  const dur = reduce ? 0 : 0.32;
  const ease = [0.32, 0.72, 0, 1] as const;

  return (
    <div
      className={["w-full max-w-[26rem] rounded-xl border border-current/15 text-[14px] leading-snug", className]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-current/40"
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className="shrink-0 opacity-70">
          <path d="M8 1.75l1.4 4.85 4.85 1.4-4.85 1.4L8 14.25l-1.4-4.85L1.75 8l4.85-1.4L8 1.75z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
        <span className="min-w-0 flex-1 truncate font-medium" aria-live="polite">
          {done ? (
            finalTitle
          ) : reduce ? (
            title
          ) : (
            <motion.span
              style={{
                display: "inline-block",
                backgroundImage:
                  "linear-gradient(100deg, color-mix(in oklab, currentColor 45%, transparent) 40%, currentColor 50%, color-mix(in oklab, currentColor 45%, transparent) 60%)",
                backgroundSize: "300% 100%",
                
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
              initial={{ backgroundPositionX: "100%" }}
              animate={{ backgroundPositionX: "0%" }}
              transition={{ duration: 1.9, ease: "linear", repeat: Infinity }}
            >
              {title}
            </motion.span>
          )}
        </span>
        {!done && <span className="shrink-0 tabular-nums opacity-55">{fmt(elapsed)} s</span>}
        <motion.svg
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          aria-hidden="true"
          className="shrink-0 opacity-60"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: dur, ease }}
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            key="panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: dur, ease }}
            style={{ overflow: "hidden" }}
          >
            <ol className="relative m-0 list-none px-3.5 pt-0.5 pb-3.5">
              <div aria-hidden="true" className="absolute top-3 bottom-[26px] left-[21.5px] w-px bg-current opacity-[0.12]" />
              <AnimatePresence initial={!done}>
                {steps.slice(0, shown).map((text, i) => {
                  const s = status(i);
                  return (
                    <motion.li
                      key={i}
                      initial={reduce || done ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      transition={{ duration: dur, ease }}
                      style={{ overflow: "hidden" }}
                    >
                      <div className="flex items-start gap-2.5 py-1.5">
                        <span className="mt-px">
                          <StepIcon status={s} still={reduce} />
                        </span>
                        <span
                          className="transition-opacity duration-300"
                          style={{ opacity: s === "active" ? 1 : s === "done" ? 0.62 : 0.4 }}
                        >
                          {text}
                        </span>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
