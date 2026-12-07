"use client";

import { useId, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import { motion, useReducedMotion } from "motion/react";

export type SwitchSize = "sm" | "md";
export type SwitchLabelPosition = "left" | "right";

export type SwitchProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "role" | "type" | "value" | "defaultValue" | "children" | "onChange" | "prefix"
> & {
  /** Estado controlado. */
  checked?: boolean;
  /** Estado inicial quando não controlado. */
  defaultChecked?: boolean;
  /** Chamado ao alternar (clique, Espaço ou Enter). */
  onCheckedChange?: (checked: boolean) => void;
  /** Texto clicável ao lado do interruptor. */
  label?: ReactNode;
  /** Texto de apoio abaixo do label, ligado por aria-describedby. */
  description?: ReactNode;
  /** Lado em que o texto fica: "right" (padrão) ou "left". */
  labelPosition?: SwitchLabelPosition;
  /** Tamanho: sm 32x20px, md 40x24px. */
  size?: SwitchSize;
  /** Ícone dentro do botão quando ligado. */
  checkedIcon?: ReactNode;
  /** Ícone dentro do botão quando desligado. */
  uncheckedIcon?: ReactNode;
  /** Estado de erro: borda vermelha e aria-invalid. */
  invalid?: boolean;
  /** Obrigatório: vira aria-required (o botão não valida formulário nativo). */
  required?: boolean;
  /** Nome do campo no <form>. Só vai no envio quando ligado. */
  name?: string;
  /** Valor enviado no <form> quando ligado. */
  value?: string;
  /** Classes extras no contêiner (interruptor + texto). */
  className?: string;
  /** Classes extras na trilha. */
  trackClassName?: string;
  ref?: Ref<HTMLButtonElement>;
};

// trilha com borda de 1px; o botão (thumb) é posicionado dentro dela com 2px de folga
const DIM: Record<SwitchSize, { track: string; thumb: number; travel: number; stretch: number; icon: string; text: string }> = {
  sm: { track: "h-5 w-8", thumb: 14, travel: 12, stretch: 3, icon: "size-2.5", text: "text-[13px] leading-5" },
  md: { track: "h-6 w-10", thumb: 18, travel: 16, stretch: 4, icon: "size-3", text: "text-sm leading-6" },
};

export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  labelPosition = "right",
  size = "md",
  checkedIcon,
  uncheckedIcon,
  invalid,
  required,
  name,
  value,
  className,
  trackClassName,
  disabled,
  id,
  ref,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  "aria-describedby": describedByProp,
  "aria-invalid": ariaInvalid,
  ...rest
}: SwitchProps) {
  const reduce = useReducedMotion() ?? false;
  const autoId = useId();
  const buttonId = id ?? `${autoId}-switch`;
  const descId = `${buttonId}-desc`;

  const controlled = checked !== undefined;
  const [inner, setInner] = useState(defaultChecked);
  const [pressed, setPressed] = useState(false);
  const on = controlled ? checked : inner;
  const isInvalid = invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false");
  const d = DIM[size];

  const describedBy = [describedByProp, description != null ? descId : undefined].filter(Boolean).join(" ") || undefined;
  const stretch = pressed && !reduce && !disabled ? d.stretch : 0;
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 30, mass: 0.7 };
  const fade = reduce ? { duration: 0 } : { duration: 0.15 };

  return (
    <div
      data-disabled={disabled ? "" : undefined}
      className={[
        "inline-flex items-start gap-3 text-reluz-fg",
        labelPosition === "left" ? "flex-row-reverse" : "",
        disabled ? "opacity-50" : "",
        className ?? "",
      ].join(" ")}
    >
      <button
        {...rest}
        ref={ref}
        id={buttonId}
        type="button"
        role="switch"
        aria-checked={on}
        aria-required={required ? true : undefined}
        aria-invalid={isInvalid ? true : undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        data-state={on ? "checked" : "unchecked"}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          const next = !on;
          if (!controlled) setInner(next);
          onCheckedChange?.(next);
        }}
        onPointerDown={(e) => {
          onPointerDown?.(e);
          setPressed(true);
        }}
        onPointerUp={(e) => {
          onPointerUp?.(e);
          setPressed(false);
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          setPressed(false);
        }}
        onPointerCancel={(e) => {
          onPointerCancel?.(e);
          setPressed(false);
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.key === " " || e.key === "Enter") setPressed(true);
        }}
        onKeyUp={(e) => {
          onKeyUp?.(e);
          setPressed(false);
        }}
        onBlur={(e) => {
          onBlur?.(e);
          setPressed(false);
        }}
        className={[
          "relative inline-block shrink-0 cursor-pointer rounded-full border p-0 shadow-reluz outline-none",
          "transition-[background-color,border-color,box-shadow] duration-200 ease-out",
          "focus-visible:ring-2 focus-visible:ring-reluz-ring focus-visible:ring-offset-2 focus-visible:ring-offset-reluz-bg",
          on ? "border-reluz-accent bg-reluz-accent" : "border-reluz-border bg-reluz-subtle hover:border-reluz-muted",
          isInvalid ? "!border-reluz-danger focus-visible:ring-reluz-danger" : "",
          isInvalid && on ? "!bg-reluz-danger" : "",
          disabled ? "cursor-not-allowed" : "",
          d.track,
          trackClassName ?? "",
        ].join(" ")}
      >
        <motion.span
          aria-hidden
          initial={false}
          animate={{ x: on ? d.travel - stretch : 0, width: d.thumb + stretch }}
          transition={spring}
          style={{ height: d.thumb }}
          className={[
            "pointer-events-none absolute left-0.5 top-0.5 grid place-items-center rounded-full shadow-reluz",
            "transition-colors duration-200",
            on ? "bg-reluz-accent-fg text-reluz-accent" : "bg-reluz-muted text-reluz-bg",
            isInvalid && on ? "!text-reluz-danger" : "",
          ].join(" ")}
        >
          {(checkedIcon != null || uncheckedIcon != null) && (
            <>
              <motion.span
                initial={false}
                animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
                transition={fade}
                className={["absolute inline-flex items-center justify-center [&>svg]:size-full", d.icon].join(" ")}
              >
                {checkedIcon}
              </motion.span>
              <motion.span
                initial={false}
                animate={{ opacity: on ? 0 : 1, scale: on ? 0.6 : 1 }}
                transition={fade}
                className={["absolute inline-flex items-center justify-center [&>svg]:size-full", d.icon].join(" ")}
              >
                {uncheckedIcon}
              </motion.span>
            </>
          )}
        </motion.span>
      </button>
      {name != null && on && !disabled && <input type="hidden" name={name} value={value ?? "on"} />}
      {(label != null || description != null) && (
        <span className="flex min-w-0 flex-col gap-0.5">
          {label != null && (
            <label
              htmlFor={buttonId}
              className={["select-none font-medium", d.text, disabled ? "cursor-not-allowed" : "cursor-pointer"].join(" ")}
            >
              {label}
            </label>
          )}
          {description != null && (
            <span id={descId} className={["text-reluz-muted", size === "sm" ? "text-xs" : "text-[13px]"].join(" ")}>
              {description}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
