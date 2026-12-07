"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

export type ChatBubbleProps = {
  /** Quem fala: "in" é a mensagem recebida (esquerda), "out" a enviada (direita). */
  side?: "in" | "out";
  /** Fundo do balão de saída. Sem valor, usa a pérola do tema (escura no claro, clara no escuro). */
  color?: string;
  /** Linha pequena embaixo do balão (hora, nome, status). */
  meta?: ReactNode;
  /** Entra subindo de leve. */
  animate?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

/** Texto legível sobre um fundo em hex; qualquer outro formato cai no padrão do tema. */
function inkFor(color: string): string | undefined {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return undefined;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.4 ? "#141414" : "#f5f5f7";
}

export function ChatBubble({ side = "in", color, meta, animate = true, className, style, children }: ChatBubbleProps) {
  const reduce = useReducedMotion();
  const out = side === "out";
  const custom = out && color ? { background: color, color: inkFor(color) } : undefined;
  const move = animate && !reduce;

  return (
    <motion.div
      initial={animate ? (move ? { opacity: 0, y: 8, scale: 0.98 } : { opacity: 0 }) : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduce ? 0.15 : 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={[
        "flex max-w-[82%] flex-col gap-1",
        out ? "ml-auto items-end" : "items-start",
        className ?? "",
      ].join(" ")}
      style={{ transformOrigin: out ? "100% 100%" : "0% 100%", ...style }}
    >
      <div
        className={[
          "rounded-[18px] px-3.5 py-2.5 text-[14.5px] leading-[1.5] [text-wrap:pretty]",
          out
            ? "rounded-br-[6px] bg-[#1d1d1f] text-[#f5f5f7] shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] dark:bg-[#f4f1ea] dark:text-[#141414]"
            : "rounded-bl-[6px] bg-white text-[#1d1d1f] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08),inset_0_1px_0_rgb(255_255_255/0.05)] dark:bg-[#1b1b1e] dark:text-[#f5f5f7] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.05)]",
        ].join(" ")}
        style={custom}
      >
        {children}
      </div>
      {meta != null && meta !== false && (
        <div className="px-1.5 text-[11.5px] text-[#86868b] dark:text-[#6e6e73]">{meta}</div>
      )}
    </motion.div>
  );
}
