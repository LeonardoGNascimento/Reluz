"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type DragEvent, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type AnimationPlaybackControlsWithThen } from "motion/react";

export type UploadPillProps = {
  /** Texto em repouso. */
  label?: string;
  /** Texto enquanto um arquivo está sobre a pílula. */
  dragLabel?: string;
  /** Tipos aceitos, no formato do atributo `accept` (ex.: "image/*,.pdf"). */
  accept?: string;
  /** Envio de verdade: chame `progress(0 a 1)` enquanto sobe. Sem ele, o envio é simulado. */
  upload?: (file: File, progress: (value: number) => void) => Promise<void>;
  /** Chamado quando termina de enviar. */
  onDone?: (file: File) => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
};

type Phase = "idle" | "drag" | "uploading" | "done";

const R = 19;
const CIRC = 2 * Math.PI * R;
const GREEN = "#22c55e";
const SPRING = { type: "spring", stiffness: 380, damping: 34, mass: 0.8 } as const;
const EASE = [0.3, 0.7, 0.2, 1] as const;
const SIMULATED_MS = 1400;
const HOLD_DONE_MS = 2400;

function fmt(bytes: number) {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function UploadPill({
  label = "Solte um arquivo ou toque",
  dragLabel = "Pode soltar",
  accept,
  upload,
  onDone,
  disabled = false,
  className,
  style,
}: UploadPillProps) {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("idle");
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [percent, setPercent] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const progress = useMotionValue(0);
  const dash = useTransform(progress, (v) => CIRC * (1 - v));
  const anim = useRef<AnimationPlaybackControlsWithThen | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const runId = useRef(0);

  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useMotionValueEvent(progress, "change", (v) => setPercent(Math.round(v * 100)));

  useEffect(
    () => () => {
      runId.current++;
      anim.current?.stop();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const reset = useCallback(() => {
    runId.current++;
    anim.current?.stop();
    if (timer.current) clearTimeout(timer.current);
    go("idle");
    progress.set(0);
    setFile(null);
  }, [go, progress]);

  const start = async (f: File) => {
    const id = ++runId.current;
    anim.current?.stop();
    if (timer.current) clearTimeout(timer.current);
    setFile({ name: f.name, size: f.size });
    progress.set(0);
    go("uploading");
    try {
      if (upload) {
        await upload(f, (v) => {
          if (runId.current === id) progress.set(Math.min(1, Math.max(0, v)));
        });
      } else {
        await new Promise<void>((resolve) => {
          anim.current = animate(progress, 1, { duration: SIMULATED_MS / 1000, ease: [0.25, 0.6, 0.3, 1], onComplete: resolve });
        });
      }
    } catch {
      if (runId.current === id) reset();
      return;
    }
    if (runId.current !== id) return;
    progress.set(1);
    go("done");
    onDone?.(f);
    timer.current = setTimeout(reset, HOLD_DONE_MS);
  };

  const busy = phase === "uploading" || phase === "done";

  const receive = (list: FileList | null) => {
    const f = list?.[0];
    if (!f || disabled) {
      if (phaseRef.current === "drag") go("idle");
      return;
    }
    void start(f);
  };

  const open = () => {
    if (disabled || busy) return;
    inputRef.current?.click();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    } else if (e.key === "Escape" && busy) reset();
  };

  const onDrag = (e: DragEvent<HTMLDivElement>) => {
    if (disabled || busy) return;
    e.preventDefault();
    if (phaseRef.current !== "drag") go("drag");
  };

  const onLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    if (phaseRef.current === "drag") go("idle");
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (disabled || busy) return;
    receive(e.dataTransfer.files);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    receive(e.target.files);
    e.target.value = "";
  };

  const filled = phase === "idle" || phase === "drag";
  const title = busy && file ? file.name : phase === "drag" ? dragLabel : label;
  const sub = !file ? "" : phase === "done" ? `Enviado · ${fmt(file.size)}` : `${fmt(file.size * (percent / 100))} de ${fmt(file.size)}`;
  const aria = phase === "uploading" ? `Enviando ${file?.name}, ${percent}%` : phase === "done" ? `${file?.name} enviado` : phase === "drag" ? dragLabel : label;

  return (
    <motion.div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={aria}
      aria-disabled={disabled || undefined}
      aria-busy={phase === "uploading"}
      onClick={open}
      onKeyDown={onKey}
      onDragEnter={onDrag}
      onDragOver={onDrag}
      onDragLeave={onLeave}
      onDrop={onDrop}
      layout
      transition={{ layout: reduced ? { duration: 0 } : SPRING }}
      style={{ borderRadius: 32, ...style }}
      className={[
        "relative inline-flex h-16 select-none items-center gap-3 py-2 pr-[18px] pl-2 outline-offset-4 transition-[background-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-current",
        phase === "drag"
          ? "bg-[color-mix(in_srgb,currentColor_12%,transparent)] shadow-[inset_0_0_0_2px_currentColor]"
          : "bg-[color-mix(in_srgb,currentColor_7%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,currentColor_10%,transparent)]",
        !busy && !disabled && phase === "idle" ? "hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)]" : "",
        disabled ? "cursor-not-allowed opacity-50" : busy ? "cursor-default" : "cursor-pointer",
        className ?? "",
      ].join(" ")}
    >
      <input ref={inputRef} type="file" hidden accept={accept} onChange={onChange} tabIndex={-1} />
      <motion.span layout="position" className="relative isolate grid size-12 flex-none place-items-center rounded-full">
        <span aria-hidden className="absolute inset-0 rounded-full bg-current transition-opacity duration-300" style={{ opacity: filled ? 1 : 0 }} />
        <svg width={48} height={48} viewBox="0 0 48 48" aria-hidden className="absolute inset-0 -rotate-90">
          <circle cx={24} cy={24} r={R} fill="none" stroke="currentColor" strokeWidth={3} className="transition-[stroke-opacity] duration-300" strokeOpacity={phase === "uploading" ? 0.16 : 0} />
          <motion.circle
            cx={24}
            cy={24}
            r={R}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            style={{ strokeDashoffset: dash, stroke: phase === "done" ? GREEN : "currentColor", opacity: busy ? 1 : 0 }}
          />
        </svg>
        <AnimatePresence mode="popLayout" initial={false}>
          {phase === "done" ? (
            <motion.svg
              key="check"
              width={22}
              height={22}
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden
              className="relative z-10"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={SPRING}
            >
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" stroke={GREEN} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: EASE, delay: 0.08 }} />
            </motion.svg>
          ) : phase === "uploading" ? (
            <motion.span
              key="pct"
              className="relative z-10 text-[12px] leading-none font-bold tabular-nums"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {percent}
            </motion.span>
          ) : (
            <motion.svg
              key="arrow"
              width={20}
              height={20}
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden
              className="relative z-10 text-white mix-blend-difference"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SPRING}
            >
              <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.span>
      <motion.span layout="position" className="grid min-w-0 leading-tight">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.b
            key={busy ? "file" : phase}
            className="max-w-[220px] overflow-hidden text-[15px] font-semibold text-ellipsis whitespace-nowrap"
            initial={{ opacity: 0, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -8 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            {title}
          </motion.b>
        </AnimatePresence>
        {busy && (
          <span className="max-w-[220px] overflow-hidden text-[13px] text-ellipsis whitespace-nowrap tabular-nums opacity-60" aria-hidden>
            {sub}
          </span>
        )}
      </motion.span>
      <AnimatePresence initial={false}>
        {phase === "uploading" && (
          <motion.button
            key="cancel"
            type="button"
            aria-label="Cancelar envio"
            onClick={(e) => {
              e.stopPropagation();
              reset();
            }}
            className="grid size-8 flex-none cursor-pointer place-items-center rounded-full bg-[color-mix(in_srgb,currentColor_12%,transparent)] text-current transition-colors hover:bg-[color-mix(in_srgb,currentColor_20%,transparent)] focus-visible:outline-2 focus-visible:outline-current"
            initial={{ opacity: 0, scale: 0.6, width: 0, marginLeft: -12 }}
            animate={{ opacity: 1, scale: 1, width: 32, marginLeft: 0 }}
            exit={{ opacity: 0, scale: 0.6, width: 0, marginLeft: -12 }}
            transition={reduced ? { duration: 0 } : SPRING}
          >
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
