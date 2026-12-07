"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";

export type PearlShineProps = {
  /** Texto que recebe o brilho. */
  children?: ReactNode;
  /** Tag do elemento. */
  as?: ElementType;
  /** Cor base do texto. */
  color?: string;
  /** Cor do brilho. Padrão: a cor do texto herdada (escura no tema claro, clara no escuro). */
  shine?: string;
  /** Segundos por passada. */
  speed?: number;
  /** Largura do brilho, em %. */
  width?: number;
  /** Para de brilhar. */
  disabled?: boolean;
  /** Classes do elemento. O padrão define tamanho, peso e tracking; passe as suas para trocar. */
  className?: string;
  style?: CSSProperties;
};

const CSS = `@keyframes reluz-pearl-shine{from{background-position:100% 0}to{background-position:-50% 0}}
@media (prefers-reduced-motion:reduce){.reluz-pearl-shine{animation:none!important;background-position:100% 0!important}}`;

/**
 * Um brilho perolado atravessa o texto devagar. Só um gradiente recortado
 * no texto e animado em CSS, sem JS.
 */
export function PearlShine({
  children = "Pedir à equipe",
  as: Tag = "span",
  color = "#86868b",
  shine = "currentColor",
  speed = 3.2,
  width = 22,
  disabled = false,
  className = "text-[clamp(2.25rem,9vw,4.95rem)] font-semibold tracking-[-0.065em] text-center text-balance",
  style,
}: PearlShineProps) {
  const a = 50 - width;
  const b = 50 + width;
  const merged: CSSProperties = {
    display: "inline-block",
    backgroundImage: `linear-gradient(105deg, ${color} ${a}%, ${shine} 50%, ${color} ${b}%)`,
    backgroundSize: "250% 100%",
    backgroundPosition: "100% 0",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    animation: disabled
      ? "none"
      : `reluz-pearl-shine ${speed}s cubic-bezier(0.45, 0, 0.25, 1) infinite`,
    ...style,
  };
  return (
    <Tag className={`reluz-pearl-shine ${className}`} style={merged}>
      {children}
      <style>{CSS}</style>
    </Tag>
  );
}
