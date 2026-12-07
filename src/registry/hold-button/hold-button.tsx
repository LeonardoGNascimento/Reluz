"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControlsWithThen } from "motion/react";

export type HoldButtonProps = {
  /** Rótulo em repouso. */
  label?: string;
  /** Rótulo enquanto segura. Padrão: o mesmo de `label`. */
  holdingLabel?: string;
  /** Rótulo depois de confirmar. */
  doneLabel?: string;
  /** Tempo de segurar, em ms. */
  duration?: number;
  /** Tempo até voltar ao normal depois de confirmar, em ms. */
  resetAfter?: number;
  tone?: "neutral" | "danger";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Chamado quando o preenchimento chega ao fim. */
  onConfirm?: () => void;
  className?: string;
  style?: CSSProperties;
};

type Phase = "idle" | "holding" | "done";

const SIZES = {
  sm: "h-9 px-4 text-[13px] gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-14 px-7 text-base gap-2.5",
} as const;

// base = superfície em repouso; fill = cor que varre o botão (com o texto invertido).
const TONES = {
  neutral: {
    base: "bg-white text-[#18181a] shadow-[inset_0_0_0_1px_rgba(24,24,26,0.14)] dark:bg-[#232326] dark:text-[#f3f2ef] dark:shadow-[inset_0_0_0_1px_rgba(243,242,239,0.14)]",
    fill: "bg-[#18181a] text-[#f3f2ef] dark:bg-[#f3f2ef] dark:text-[#18181a]",
    ring: "focus-visible:outline-[#18181a] dark:focus-visible:outline-[#f3f2ef]",
  },
  danger: {
    base: "bg-[#fbeceb] text-[#a3231c] shadow-[inset_0_0_0_1px_rgba(163,35,28,0.22)] dark:bg-[#2b1918] dark:text-[#ff9b93] dark:shadow-[inset_0_0_0_1px_rgba(255,155,147,0.22)]",
    fill: "bg-[#c8372d] text-white dark:bg-[#e5493e] dark:text-white",
    ring: "focus-visible:outline-[#c8372d] dark:focus-visible:outline-[#ff9b93]",
  },
} as const;

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="size-[1.1em] shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path d="M3.5 8.5l3 3 6-7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: [0.3, 0.7, 0.2, 1], delay: 0.05 }} />
    </svg>
  );
}

function Content({ phase, text, reduced }: { phase: Phase; text: string; reduced: boolean }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={phase}
        className="inline-flex items-center gap-[inherit] whitespace-nowrap"
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(3px)" }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(3px)" }}
        transition={{ duration: 0.22, ease: [0.3, 0.7, 0.2, 1] }}
      >
        {phase === "done" && <Check />}
        {text}
      </motion.span>
    </AnimatePresence>
  );
}

export function HoldButton({
  label = "Segure para excluir",
  holdingLabel,
  doneLabel = "Excluído",
  duration = 1200,
  resetAfter = 1800,
  tone = "danger",
  size = "md",
  disabled = false,
  onConfirm,
  className,
  style,
}: HoldButtonProps) {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const progress = useMotionValue(0);
  const clip = useTransform(progress, (p) => `inset(0 ${(1 - Math.min(1, Math.max(0, p))) * 100}% 0 0)`);
  const anim = useRef<AnimationPlaybackControlsWithThen | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmRef = useRef(onConfirm);
  useEffect(() => {
    confirmRef.current = onConfirm;
  }, [onConfirm]);

  const holding = holdingLabel ?? label;
  const t = TONES[tone];

  const setP = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useEffect(
    () => () => {
      anim.current?.stop();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const release = useCallback(() => {
    if (phaseRef.current !== "holding") return;
    anim.current?.stop();
    setP("idle");
    anim.current = reduced
      ? animate(progress, 0, { duration: 0.15 })
      : animate(progress, 0, { type: "spring", stiffness: 240, damping: 30 });
  }, [progress, reduced, setP]);

  const start = useCallback(() => {
    if (disabled || phaseRef.current !== "idle") return;
    anim.current?.stop();
    setP("holding");
    anim.current = animate(progress, 1, {
      duration: duration / 1000,
      ease: "linear",
      onComplete: () => {
        if (phaseRef.current !== "holding") return;
        setP("done");
        confirmRef.current?.();
        timer.current = setTimeout(() => {
          anim.current = animate(progress, 0, { duration: reduced ? 0.15 : 0.45, ease: [0.3, 0.7, 0.2, 1] });
          setP("idle");
        }, resetAfter);
      },
    });
  }, [disabled, duration, progress, reduced, resetAfter, setP]);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      start();
    }
  };
  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") release();
  };

  const text = phase === "done" ? doneLabel : phase === "holding" ? holding : label;
  const sizer = [label, holding, doneLabel];

  return (
    <>
      <motion.button
        type="button"
        disabled={disabled}
        onPointerDown={onPointerDown}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={release}
        onContextMenu={(e) => e.preventDefault()}
        animate={{ scale: phase === "holding" && !reduced ? 0.965 : 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 26 }}
        style={style}
        className={`relative inline-flex cursor-pointer touch-manipulation select-none items-center justify-center overflow-hidden rounded-xl font-medium outline-2 outline-offset-2 outline-transparent transition-opacity [-webkit-touch-callout:none] disabled:cursor-not-allowed disabled:opacity-50 ${SIZES[size]} ${t.base} ${t.ring} ${className ?? ""}`}
      >
        {/* reserva a largura do maior rótulo para o botão não pular */}
        <span aria-hidden className="invisible grid h-0 overflow-hidden whitespace-nowrap">
          {sizer.map((s, i) => (
            <span key={i} className="col-start-1 row-start-1 px-[1.1em]">
              {s}
            </span>
          ))}
        </span>
        <span className="absolute inset-0 flex items-center justify-center gap-[inherit]">
          <Content phase={phase} text={text} reduced={reduced} />
        </span>
        <motion.span aria-hidden style={{ clipPath: clip }} className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-[inherit] ${t.fill}`}>
          <Content phase={phase} text={text} reduced={reduced} />
        </motion.span>
      </motion.button>
      <span role="status" aria-live="polite" className="sr-only">
        {phase === "holding" ? "Segurando, continue segurando para confirmar" : phase === "done" ? doneLabel : ""}
      </span>
    </>
  );
}
