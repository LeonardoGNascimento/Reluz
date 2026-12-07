"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type ReasoningProps = {
  /** Enquanto for true, abre sozinho e mostra o título com brilho e o cursor piscando no fim do texto. */
  isStreaming?: boolean;
  /** Segundos pensando, usado no título "Pensou por Ns". */
  duration?: number;
  /** Recolhe sozinho um tempo depois que o texto termina de chegar. */
  autoClose?: boolean;
  /** Espera antes de recolher, em milissegundos. */
  autoCloseDelay?: number;
  /** Controle de aberto/fechado (controlado). */
  open?: boolean;
  /** Estado inicial quando não controlado. Padrão: abre se estiver em streaming. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Título enquanto pensa. */
  streamingLabel?: string;
  /** Título ao terminar, recebe a duração em segundos. */
  doneLabel?: (seconds?: number) => string;
  className?: string;
  style?: CSSProperties;
  /** Texto do pensamento. Texto simples vira parágrafo; elementos entram como estão. */
  children?: ReactNode;
};


function defaultDone(seconds?: number) {
  return seconds == null ? "Pensou por alguns segundos" : `Pensou por ${seconds}s`;
}

// Ícones Brain e CaretDown: Phosphor Icons (https://phosphoricons.com), licença MIT,
// Copyright (c) 2020 Phosphor Icons.
function Brain() {
  return (
    <svg width="15" height="15" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
      <path d="M212,76V72a44,44,0,0,0-74.86-31.31,3.93,3.93,0,0,0-1.14,2.8v88.72a4,4,0,0,0,6.2,3.33A47.67,47.67,0,0,1,167.68,128a8.18,8.18,0,0,1,8.31,7.58,8,8,0,0,1-8,8.42,32,32,0,0,0-32,32v33.88a4,4,0,0,0,1.49,3.12,47.92,47.92,0,0,0,74.21-17.16,4,4,0,0,0-4.49-5.56A68.06,68.06,0,0,1,192,192h-7.73a8.18,8.18,0,0,1-8.25-7.47,8,8,0,0,1,8-8.53h8a51.6,51.6,0,0,0,24-5.88v0A52,52,0,0,0,212,76Zm-12,36h-4a36,36,0,0,1-36-36V72a8,8,0,0,1,16,0v4a20,20,0,0,0,20,20h4a8,8,0,0,1,0,16ZM88,28A44.05,44.05,0,0,0,44,72v4a52,52,0,0,0-4,94.12h0A51.6,51.6,0,0,0,64,176h7.73A8.18,8.18,0,0,1,80,183.47,8,8,0,0,1,72,192H64a67.48,67.48,0,0,1-15.21-1.73,4,4,0,0,0-4.5,5.55A47.93,47.93,0,0,0,118.51,213a4,4,0,0,0,1.49-3.12V176a32,32,0,0,0-32-32,8,8,0,0,1-8-8.42A8.18,8.18,0,0,1,88.32,128a47.67,47.67,0,0,1,25.48,7.54,4,4,0,0,0,6.2-3.33V43.49a4,4,0,0,0-1.14-2.81A43.85,43.85,0,0,0,88,28Zm8,48a36,36,0,0,1-36,36H56a8,8,0,0,1,0-16h4A20,20,0,0,0,80,76V72a8,8,0,0,1,16,0Z" />
    </svg>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      className={`shrink-0 text-[#86868b] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:text-[#6e6e73] ${open ? "rotate-180" : ""}`}
    >
      <path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z" />
    </svg>
  );
}

export function Reasoning({
  isStreaming = false,
  duration,
  autoClose = true,
  autoCloseDelay = 1000,
  open: openProp,
  defaultOpen,
  onOpenChange,
  streamingLabel = "Pensando…",
  doneLabel = defaultDone,
  className,
  style,
  children,
}: ReasoningProps) {
  const reduce = useReducedMotion();
  const panelId = useId();
  const [innerOpen, setInnerOpen] = useState(defaultOpen ?? isStreaming);
  const [prevStreaming, setPrevStreaming] = useState(isStreaming);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : innerOpen;
  const everStreamed = useRef(isStreaming);
  const scroller = useRef<HTMLDivElement>(null);

  const setOpen = useCallback(
    (v: boolean) => {
      if (!controlled) setInnerOpen(v);
      onOpenChange?.(v);
    },
    [controlled, onOpenChange],
  );

  // Começou a chegar texto: abre sozinho (ajuste de estado durante o render, sem efeito).
  if (prevStreaming !== isStreaming) {
    setPrevStreaming(isStreaming);
    if (isStreaming && !open) setOpen(true);
  }

  useEffect(() => {
    if (isStreaming) everStreamed.current = true;
  }, [isStreaming]);

  // Terminou: recolhe depois de um instante.
  useEffect(() => {
    if (isStreaming || !autoClose || !everStreamed.current || !open) return;
    const id = setTimeout(() => setOpen(false), autoCloseDelay);
    return () => clearTimeout(id);
  }, [isStreaming, autoClose, autoCloseDelay, open, setOpen]);

  // Acompanha o fim do texto enquanto ele cresce.
  useEffect(() => {
    if (isStreaming && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [children, isStreaming]);

  const label = isStreaming ? streamingLabel : doneLabel(duration != null ? Math.round(duration) : undefined);
  const caret = isStreaming ? (
    <span
      aria-hidden="true"
      className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] rounded-full bg-[#515154] motion-safe:animate-[reluz-reasoning-caret_1s_steps(1)_infinite] dark:bg-[#a1a1a6]"
    />
  ) : null;
  const body =
    typeof children === "string" ? (
      <p className="[text-wrap:pretty]">
        {children}
        {caret}
      </p>
    ) : (
      <>
        {children}
        {caret}
      </>
    );

  return (
    <div
      className={[
        "relative isolate w-full rounded-[22px] border border-black/[0.08] bg-white text-[#1d1d1f] shadow-[0_0_0_1px_#0000000f,0_1px_2px_#0000000a,0_24px_48px_-28px_#0003]",
        "dark:border-white/[0.08] dark:bg-[#141416] dark:text-[#f5f5f7] dark:shadow-[0_0_0_1px_#ffffff12,inset_0_1px_0_#ffffff0a,0_30px_60px_-30px_#000000e6]",
        "[--lr-ink:#1d1d1f] [--lr-ink-3:#86868b] dark:[--lr-ink:#f5f5f7] dark:[--lr-ink-3:#6e6e73]",
        className ?? "",
      ].join(" ")}
      style={style}
    >
      <style>{`@keyframes reluz-reasoning-caret{50%{opacity:0}}
@keyframes reluz-reasoning-shimmer{from{background-position:100% center,0 0}to{background-position:0% center,0 0}}
.reluz-reasoning-shimmer{display:inline-block;color:transparent;-webkit-background-clip:text;background-clip:text;
background-image:linear-gradient(90deg,transparent calc(50% - 24px),var(--lr-ink),transparent calc(50% + 24px)),linear-gradient(var(--lr-ink-3),var(--lr-ink-3));
background-size:250% 100%,auto;background-repeat:no-repeat,padding-box;animation:reluz-reasoning-shimmer 1.4s linear infinite}
@media (prefers-reduced-motion:reduce){.reluz-reasoning-shimmer{animation:none;background-image:none;color:var(--lr-ink-3)}}`}</style>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2.5 rounded-[22px] px-3 py-2.5 text-left text-[14px] font-medium outline-none transition-colors hover:bg-[#1d1d1f]/[0.03] focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/20 dark:hover:bg-[#f5f5f7]/[0.03] dark:focus-visible:ring-[#f5f5f7]/20"
      >
        <span
          className={[
            "grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-500",
            isStreaming
              ? "bg-[#9a93ad]/[0.16] text-[#9a93ad]"
              : "bg-[#efeff1] text-[#86868b] dark:bg-[#08080a] dark:text-[#6e6e73]",
          ].join(" ")}
        >
          <Brain />
        </span>
        <span className="relative min-w-0 flex-1 truncate text-[#515154] dark:text-[#a1a1a6]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={isStreaming ? "streaming" : "done"}
              className="inline-block"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0.12 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {isStreaming ? <span className="reluz-reasoning-shimmer">{label}</span> : label}
            </motion.span>
          </AnimatePresence>
        </span>
        <Chevron open={open} />
      </button>

      <motion.div
        id={panelId}
        className="overflow-hidden"
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={
          reduce
            ? { duration: 0 }
            : { height: { type: "spring", duration: 0.35, bounce: 0 }, opacity: { duration: 0.22, ease: [0.25, 0.3, 0.5, 1] } }
        }
        aria-hidden={!open}
        inert={!open}
      >
        <div className="px-3 pb-3">
          <div
            ref={scroller}
            className="max-h-[220px] max-sm:max-h-[128px] overflow-y-auto rounded-[16px] border border-black/[0.08] bg-[#efeff1] px-4 py-3 [scrollbar-width:thin] dark:border-white/[0.08] dark:bg-[#08080a]"
          >
            <div className="space-y-2.5 border-l-2 border-black/[0.14] pl-3.5 text-[14px] leading-[1.55] text-[#515154] dark:border-white/[0.14] dark:text-[#a1a1a6]">
              {body}
            </div>
          </div>
        </div>
      </motion.div>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] rounded-[inherit] p-[1.5px] [background:linear-gradient(180deg,#ffffff,transparent_42%)] dark:[background:linear-gradient(180deg,#ffffff38,transparent_42%)]"
        style={{
          WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
          mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
        }}
      />
    </div>
  );
}
