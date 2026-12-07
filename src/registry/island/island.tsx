"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export type IslandTone = "none" | "done" | "ask";

export type IslandProps = {
  /** Aberta mostra children; fechada mostra só a pílula compacta. */
  open?: boolean;
  /** O que a pílula compacta diz. Use <b> para o nome. */
  compact?: ReactNode;
  /** Algo à esquerda: rosto, ícone, ponto de estado. */
  lead?: ReactNode;
  /** Conteúdo exibido quando aberta. */
  children?: ReactNode;
  /** Largura aberta em px. */
  width?: number;
  /** Largura compacta em px. */
  compactWidth?: number;
  /** Cor da bordinha acesa. */
  tone?: IslandTone;
  /** Clique na pílula. */
  onToggle?: () => void;
  className?: string;
  style?: CSSProperties;
};

const TONES: Record<IslandTone, string | null> = {
  none: null,
  done: "#7fa08f",
  ask: "#c2a06e",
};
const PILL_H = 40;
const SPRING = {
  type: "spring",
  stiffness: 340,
  damping: 30,
  mass: 0.9,
} as const;
const SOFT = "cubic-bezier(0.16, 1, 0.3, 1)";

/** Ponto de estado com ping opcional, para usar em `lead`. */
export function IslandDot({
  color = "#c2a06e",
  ping = true,
}: {
  color?: string;
  ping?: boolean;
}) {
  return (
    <span
      className="relative grid size-2 shrink-0 place-items-center"
      aria-hidden="true"
    >
      {ping && (
        <span
          className="absolute inset-0 rounded-full motion-reduce:hidden"
          style={{
            background: color,
            opacity: 0.55,
            animation: "reluz-island-ping 1.8s cubic-bezier(0,0,0.2,1) infinite",
          }}
        />
      )}
      <span
        className="relative size-2 rounded-full"
        style={{ background: color }}
      />
      <style>
        {
          "@keyframes reluz-island-ping{75%,100%{transform:scale(2.4);opacity:0}}"
        }
      </style>
    </span>
  );
}

/** Cartão interno da ilha aberta. */
export function IslandCard({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[22px] bg-[#1c1c1e] p-3.5 text-[#f5f5f7] ${className}`}
    >
      {children}
    </div>
  );
}

export function Island({
  open = false,
  compact,
  lead,
  children,
  width = 440,
  compactWidth = 260,
  tone = "none",
  onToggle,
  className = "",
  style,
}: IslandProps) {
  const reduce = useReducedMotion();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [bodyH, setBodyH] = useState(148);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const read = () => setBodyH(el.offsetHeight);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const lit = TONES[tone];
  const w = open ? width : compactWidth;
  const h = open ? PILL_H + 4 + bodyH + 12 : PILL_H;
  const r = open ? 30 : PILL_H / 2;
  const spring = reduce ? { duration: 0 } : SPRING;

  return (
    <div className={`flex w-full justify-center ${className}`} style={{ containerType: "inline-size", ...style }}>
      <motion.div
        className="relative isolate overflow-hidden text-[#f5f5f7]"
        style={{
          background: "#0b0b0c",
          boxShadow: "0 24px 60px -24px rgb(0 0 0 / 0.6)",
          maxWidth: "100%",
        }}
        initial={false}
        animate={{ width: w, height: h, borderRadius: r }}
        transition={spring}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            borderRadius: "inherit",
            padding: 1.5,
            background: `linear-gradient(180deg, ${lit ? `color-mix(in srgb, ${lit} 70%, transparent)` : "#ffffff38"}, transparent 42%)`,
            WebkitMask:
              "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
            mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
          }}
        />
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="relative z-[3] flex h-10 w-full cursor-pointer items-center gap-2.5 px-2 text-left text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-inset"
          style={{ borderRadius: "inherit" }}
        >
          <span className="grid size-7 shrink-0 place-items-center">
            {lead}
          </span>
          <span className="min-w-0 flex-1 truncate text-[#8e8e93] [&_b]:font-semibold [&_b]:text-[#f5f5f7]">
            {compact}
          </span>
        </button>
        <motion.div
          className="absolute inset-x-0 top-11 px-3 pb-3"
          aria-hidden={!open}
          inert={!open}
          initial={false}
          animate={
            open
              ? { opacity: 1, filter: "blur(0px)", y: 0 }
              : { opacity: 0, filter: "blur(6px)", y: -8 }
          }
          transition={
            reduce
              ? { duration: 0 }
              : {
                  duration: open ? 0.45 : 0.18,
                  delay: open ? 0.06 : 0,
                  ease: [0.16, 1, 0.3, 1],
                }
          }
          style={{
            transitionTimingFunction: SOFT,
            pointerEvents: open ? "auto" : "none",
          }}
        >
          <div ref={bodyRef}>{children}</div>
        </motion.div>
      </motion.div>
    </div>
  );
}
