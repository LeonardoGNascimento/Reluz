"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { motion, useReducedMotion } from "motion/react";

export type RadioGroupSize = "sm" | "md";
export type RadioGroupVariant = "default" | "card";
export type RadioGroupOrientation = "vertical" | "horizontal";

export type RadioGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> & {
  /** Valor selecionado (controlado). Use "" para nenhum. */
  value?: string;
  /** Valor inicial quando não controlado. */
  defaultValue?: string;
  /** Chamado ao selecionar uma opção (clique ou setas). */
  onValueChange?: (value: string) => void;
  /** Nome do campo enviado pelo <form> (vai num input oculto). */
  name?: string;
  /** Desabilita o grupo inteiro. */
  disabled?: boolean;
  /** Marca o grupo como obrigatório (aria-required). */
  required?: boolean;
  /** Estado de erro: círculos com borda vermelha e aria-invalid. */
  invalid?: boolean;
  /** Direção da lista de opções. */
  orientation?: RadioGroupOrientation;
  /** Tamanho do círculo e do texto: sm 16px/13px, md 18px/14px. */
  size?: RadioGroupSize;
  /** "card" desenha cada opção como um cartão clicável. */
  variant?: RadioGroupVariant;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
};

export type RadioGroupItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "children" | "type" | "role"> & {
  /** Valor desta opção (obrigatório e único no grupo). */
  value: string;
  /** Texto clicável da opção. */
  label?: ReactNode;
  /** Texto de apoio abaixo do label, ligado por aria-describedby. */
  description?: ReactNode;
  /** Conteúdo extra à direita do cartão (ex.: preço). Só aparece na variante card. */
  aside?: ReactNode;
  /** Classes extras no contêiner da opção (a linha ou o cartão). */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

type Ctx = {
  value: string;
  select: (v: string) => void;
  tabValue: string | null;
  disabled: boolean;
  invalid: boolean;
  size: RadioGroupSize;
  variant: RadioGroupVariant;
  orientation: RadioGroupOrientation;
  reduce: boolean;
};

const RadioCtx = createContext<Ctx | null>(null);

const CIRCLE: Record<RadioGroupSize, string> = { sm: "size-4", md: "size-[18px]" };
const DOT: Record<RadioGroupSize, string> = { sm: "size-1.5", md: "size-2" };
const TEXT: Record<RadioGroupSize, string> = { sm: "text-[13px] leading-4", md: "text-sm leading-[18px]" };

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

export function RadioGroup({
  value,
  defaultValue = "",
  onValueChange,
  name,
  disabled = false,
  required,
  invalid,
  orientation = "vertical",
  size = "md",
  variant = "default",
  className,
  children,
  ref,
  "aria-invalid": ariaInvalid,
  ...rest
}: RadioGroupProps) {
  const reduce = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = controlled ? value : inner;
  const [tabValue, setTabValue] = useState<string | null>(null);
  const isInvalid = invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false");

  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      setRef(ref, node);
    },
    [ref],
  );

  const select = useCallback(
    (v: string) => {
      if (v === current) return;
      if (!controlled) setInner(v);
      onValueChange?.(v);
    },
    [controlled, current, onValueChange],
  );

  // roving tabindex: o selecionado (se habilitado) ou o primeiro habilitado é a única parada do Tab
  useEffect(() => {
    const items = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)') ?? []);
    const next = (items.find((i) => i.dataset.value === current) ?? items[0])?.dataset.value ?? null;
    setTabValue((prev) => (prev === next ? prev : next));
  }, [current, children, disabled]);

  const ctx: Ctx = { value: current, select, tabValue, disabled, invalid: !!isInvalid, size, variant, orientation, reduce };
  const horizontal = orientation === "horizontal";

  return (
    <RadioCtx.Provider value={ctx}>
      <div
        {...rest}
        ref={attach}
        role="radiogroup"
        aria-orientation={orientation}
        aria-required={required ? true : undefined}
        aria-invalid={isInvalid ? true : undefined}
        aria-disabled={disabled ? true : undefined}
        data-orientation={orientation}
        className={[
          "flex",
          horizontal ? "flex-row flex-wrap" : "flex-col",
          variant === "card" ? "gap-2.5" : horizontal ? "gap-x-6 gap-y-3" : "gap-3.5",
          className ?? "",
        ].join(" ")}
      >
        {children}
      </div>
      {name ? <input type="hidden" name={name} value={current} disabled={disabled} /> : null}
    </RadioCtx.Provider>
  );
}

export function RadioGroupItem({
  value,
  label,
  description,
  aside,
  className,
  disabled: disabledProp,
  id,
  ref,
  onClick,
  onKeyDown,
  "aria-describedby": describedByProp,
  ...rest
}: RadioGroupItemProps) {
  const ctx = useContext(RadioCtx);
  if (!ctx) throw new Error("RadioGroupItem precisa estar dentro de <RadioGroup>.");
  const { size, variant, reduce, invalid } = ctx;
  const autoId = useId();
  const btnId = id ?? `${autoId}-radio`;
  const labelId = `${btnId}-label`;
  const descId = `${btnId}-desc`;
  const disabled = ctx.disabled || !!disabledProp;
  const checked = ctx.value === value;
  const card = variant === "card";
  const tabIndex = disabled ? -1 : ctx.tabValue === null ? 0 : ctx.tabValue === value ? 0 : -1;

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    const group = e.currentTarget.closest<HTMLElement>('[role="radiogroup"]');
    const items = Array.from(group?.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)') ?? []);
    const at = items.indexOf(e.currentTarget);
    if (at < 0 || items.length < 2) return;
    e.preventDefault();
    const target = items[(at + dir + items.length) % items.length];
    target.focus();
    if (target.dataset.value !== undefined) ctx.select(target.dataset.value);
  };

  const describedBy = [describedByProp, description != null ? descId : undefined].filter(Boolean).join(" ") || undefined;
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 26, mass: 0.7 };

  return (
    <label
      htmlFor={btnId}
      data-checked={checked ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={[
        "group/radio flex items-start gap-2.5 text-reluz-fg",
        disabled ? "pointer-events-none opacity-50" : "cursor-pointer",
        card
          ? [
              "rounded-[calc(var(--reluz-radius)+4px)] border bg-reluz-bg p-3.5 shadow-reluz",
              "transition-[border-color,box-shadow] duration-150 ease-out",
              "has-focus-visible:ring-2 has-focus-visible:ring-reluz-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-reluz-bg",
              invalid ? "border-reluz-danger" : checked ? "border-reluz-accent shadow-[0_0_0_1px_var(--reluz-accent)]" : "border-reluz-border hover:border-reluz-muted",
              invalid && checked ? "shadow-[0_0_0_1px_var(--reluz-danger)]" : "",
              invalid ? "has-focus-visible:ring-reluz-danger" : "",
              "horizontal" === ctx.orientation ? "min-w-0 flex-1 basis-40" : "",
            ].join(" ")
          : "",
        className ?? "",
      ].join(" ")}
    >
      <button
        {...rest}
        ref={ref}
        id={btnId}
        type="button"
        role="radio"
        aria-checked={checked}
        aria-labelledby={label != null ? labelId : undefined}
        aria-describedby={describedBy}
        data-value={value}
        disabled={disabled}
        tabIndex={tabIndex}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) ctx.select(value);
        }}
        onKeyDown={handleKeyDown}
        className={[
          "grid shrink-0 cursor-[inherit] place-items-center rounded-full border bg-reluz-bg p-0 shadow-reluz outline-none",
          "transition-[border-color,box-shadow,transform] duration-150 ease-out",
          "active:scale-90 motion-reduce:active:scale-100",
          card ? "" : "hover:border-reluz-muted focus-visible:ring-2 focus-visible:ring-reluz-ring focus-visible:ring-offset-2 focus-visible:ring-offset-reluz-bg",
          checked ? "!border-reluz-accent" : "border-reluz-border",
          invalid ? "!border-reluz-danger focus-visible:ring-reluz-danger" : "",
          CIRCLE[size],
        ].join(" ")}
      >
        <motion.span
          aria-hidden
          initial={false}
          animate={reduce ? { opacity: checked ? 1 : 0 } : { scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={spring}
          className={["block rounded-full", invalid ? "bg-reluz-danger" : "bg-reluz-accent", DOT[size]].join(" ")}
        />
      </button>
      {(label != null || description != null) && (
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          {label != null && (
            <span id={labelId} className={["select-none font-medium", TEXT[size]].join(" ")}>
              {label}
            </span>
          )}
          {description != null && (
            <span id={descId} className={["select-none text-reluz-muted", size === "sm" ? "text-xs" : "text-[13px]"].join(" ")}>
              {description}
            </span>
          )}
        </span>
      )}
      {card && aside != null ? <span className={["shrink-0 font-medium", TEXT[size]].join(" ")}>{aside}</span> : null}
    </label>
  );
}
