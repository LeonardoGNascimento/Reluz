"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

type Common = {
  /** Estilo visual do botão. */
  variant?: ButtonVariant;
  /** sm 32px, md 36px, lg 40px, icon quadrado (use `aria-label`). */
  size?: ButtonSize;
  /** Mostra o spinner, marca `aria-busy` e ignora cliques. A largura não muda. */
  loading?: boolean;
  /** Ícone antes do texto. */
  leftIcon?: ReactNode;
  /** Ícone depois do texto. */
  rightIcon?: ReactNode;
  className?: string;
  children?: ReactNode;
};

// props que o React e o Motion tipam de jeitos incompatíveis
type Clash = "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd";

export type ButtonProps =
  | (Common & { as?: "button" } & Omit<ComponentPropsWithRef<"button">, keyof Common | Clash>)
  | (Common & { as: "a"; /** Desabilita o link: aria-disabled, sem foco e sem navegação. */ disabled?: boolean } & Omit<ComponentPropsWithRef<"a">, keyof Common | Clash>);

const base =
  "relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-reluz font-medium " +
  "transition-[background-color,border-color,color,box-shadow] duration-150 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reluz-ring focus-visible:ring-offset-2 focus-visible:ring-offset-reluz-bg " +
  "aria-disabled:cursor-default disabled:pointer-events-none aria-disabled:pointer-events-none";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-reluz-accent text-reluz-accent-fg shadow-reluz hover:bg-reluz-accent/90",
  secondary: "bg-reluz-border/60 text-reluz-fg hover:bg-reluz-border",
  outline: "border border-reluz-border bg-reluz-bg text-reluz-fg shadow-reluz hover:bg-reluz-subtle",
  ghost: "text-reluz-fg hover:bg-reluz-subtle",
  danger: "bg-reluz-danger text-reluz-bg shadow-reluz hover:bg-reluz-danger/90",
  link: "text-reluz-fg underline-offset-4 hover:underline",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-2.5 text-[13px]",
  md: "h-9 gap-2 px-3 text-sm",
  lg: "h-10 gap-2 px-3 text-sm",
  icon: "size-9 text-sm",
};

function Spinner() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-4 animate-spin motion-reduce:[animation-duration:2s]"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function withoutAs<T extends { as?: unknown }>(props: T) {
  const copy = { ...props };
  delete copy.as;
  return copy;
}

/**
 * Botão base da reluz. Renderiza `<button>` ou, com `as="a"`, um `<a>`. Aceita as props nativas do elemento.
 */
export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    loading = false,
    leftIcon,
    rightIcon,
    className,
    children,
    ...native
  } = withoutAs(props);
  const reduce = useReducedMotion();
  const isAnchor = props.as === "a";
  const disabled = Boolean((native as { disabled?: boolean }).disabled);
  const inert = disabled || loading;

  const cls = [
    base,
    variants[variant],
    sizes[size],
    disabled ? "opacity-50" : "",
    "[&_svg]:size-4 [&_svg]:shrink-0",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const tap = inert || reduce ? undefined : { scale: 0.97 };
  const spring = { type: "spring", stiffness: 520, damping: 28, mass: 0.6 } as const;

  const content = (
    <>
      <span
        className={`inline-flex items-center justify-center gap-[inherit] transition-opacity duration-150 ${
          loading ? "opacity-0" : ""
        }`}
      >
        {leftIcon}
        {children}
        {rightIcon}
      </span>
      {loading && (
        <motion.span
          className="absolute inset-0 inline-flex items-center justify-center"
          initial={{ opacity: 0, scale: reduce ? 1 : 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Spinner />
        </motion.span>
      )}
    </>
  );

  if (isAnchor) {
    const { onClick, tabIndex, ...a } = native as Omit<ComponentPropsWithRef<"a">, Clash> & { disabled?: boolean };
    delete a.disabled;
    return (
      <motion.a
        {...a}
        className={cls}
        aria-busy={loading || undefined}
        aria-disabled={inert || undefined}
        tabIndex={disabled ? -1 : tabIndex}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          if (inert) return e.preventDefault();
          onClick?.(e);
        }}
        whileTap={tap}
        transition={spring}
      >
        {content}
      </motion.a>
    );
  }

  const { onClick, type = "button", ...b } = native as Omit<ComponentPropsWithRef<"button">, Clash>;
  return (
    <motion.button
      {...b}
      type={type}
      className={cls}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        if (loading) return e.preventDefault();
        onClick?.(e);
      }}
      whileTap={tap}
      transition={spring}
    >
      {content}
    </motion.button>
  );
}
