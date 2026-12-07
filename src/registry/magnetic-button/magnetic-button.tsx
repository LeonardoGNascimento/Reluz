"use client";

import { useEffect, useRef, type CSSProperties, type MouseEventHandler, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

export type MagneticButtonProps = {
  /** Texto do botão. */
  label?: string;
  /** Mostra a seta ao lado do rótulo. */
  arrow?: boolean;
  /** Conteúdo próprio; substitui rótulo e seta. */
  children?: ReactNode;
  /** Quanto do deslocamento do ponteiro o botão acompanha (0 a 1). */
  strength?: number;
  /** Raio de atração, em px, medido a partir do centro do botão. */
  radius?: number;
  variant?: "solid" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  /** Rigidez da mola. */
  stiffness?: number;
  /** Amortecimento da mola. */
  damping?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  onClick?: MouseEventHandler<HTMLButtonElement>;
};

const SIZES = {
  sm: "h-10 px-5 text-[13px] gap-2",
  md: "h-12 px-7 text-sm gap-2.5",
  lg: "h-16 px-10 text-base gap-3",
} as const;

const VARIANTS = {
  solid: "bg-[#18181a] text-[#f3f2ef] dark:bg-[#f3f2ef] dark:text-[#18181a]",
  outline:
    "bg-transparent text-[#18181a] shadow-[inset_0_0_0_1.5px_rgba(24,24,26,0.85)] dark:text-[#f3f2ef] dark:shadow-[inset_0_0_0_1.5px_rgba(243,242,239,0.85)]",
  ghost: "bg-[#18181a]/[0.07] text-[#18181a] dark:bg-[#f3f2ef]/[0.09] dark:text-[#f3f2ef]",
} as const;

export function MagneticButton({
  label = "Começar agora",
  arrow = true,
  children,
  strength = 0.4,
  radius = 140,
  variant = "solid",
  size = "md",
  stiffness = 220,
  damping = 16,
  disabled = false,
  className,
  style,
  onClick,
}: MagneticButtonProps) {
  const reduced = useReducedMotion() ?? false;
  const zone = useRef<HTMLSpanElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness, damping, mass: 0.6 });
  const y = useSpring(my, { stiffness, damping, mass: 0.6 });
  // o rótulo anda mais que o corpo: parallax
  const lx = useTransform(x, (v) => v * 0.45);
  const ly = useTransform(y, (v) => v * 0.45);

  useEffect(() => {
    if (reduced || disabled) {
      mx.set(0);
      my.set(0);
      return;
    }
    const onMove = (e: PointerEvent) => {
      const el = zone.current;
      if (!el || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      // distâncias em unidades de layout: o rect encolhe dentro de um ancestral com transform
      const k = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const dx = (e.clientX - (r.left + r.width / 2)) / k;
      const dy = (e.clientY - (r.top + r.height / 2)) / k;
      const inside = Math.hypot(dx, dy) <= radius + Math.max(el.offsetWidth, el.offsetHeight) / 2;
      mx.set(inside ? dx * strength : 0);
      my.set(inside ? dy * strength : 0);
    };
    const reset = () => {
      mx.set(0);
      my.set(0);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
    };
  }, [reduced, disabled, radius, strength, mx, my]);

  return (
    <span ref={zone} className="inline-flex">
      <motion.button
        type="button"
        disabled={disabled}
        onClick={onClick}
        style={{ x, y, ...style }}
        whileTap={reduced ? undefined : { scale: 0.93 }}
        transition={{ type: "spring", stiffness: 500, damping: 22 }}
        className={`inline-flex cursor-pointer touch-manipulation select-none items-center justify-center rounded-full font-medium outline-2 outline-offset-4 outline-transparent focus-visible:outline-[#18181a] disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:outline-[#f3f2ef] ${SIZES[size]} ${VARIANTS[variant]} ${className ?? ""}`}
      >
        <motion.span style={{ x: lx, y: ly }} className="inline-flex items-center gap-[inherit] whitespace-nowrap">
          {children ?? (
            <>
              {label}
              {arrow && (
                <svg viewBox="0 0 16 16" className="size-[1.1em]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              )}
            </>
          )}
        </motion.span>
      </motion.button>
    </span>
  );
}
