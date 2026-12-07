"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { motion, useReducedMotion } from "motion/react";

export type CheckboxSize = "sm" | "md";
export type CheckedState = boolean | "indeterminate";

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "type" | "checked" | "defaultChecked" | "prefix"
> & {
  /** Estado controlado: true, false ou "indeterminate" (traço). */
  checked?: CheckedState;
  /** Estado inicial quando não controlado. */
  defaultChecked?: CheckedState;
  /** Chamado ao clicar. O indeterminado vira marcado (true). */
  onCheckedChange?: (checked: boolean) => void;
  /** Texto clicável ao lado da caixa. */
  label?: ReactNode;
  /** Texto de apoio abaixo do label, ligado por aria-describedby. */
  description?: ReactNode;
  /** Tamanho da caixa e do texto: sm 16px/13px, md 18px/14px. */
  size?: CheckboxSize;
  /** Estado de erro: borda vermelha e aria-invalid. */
  invalid?: boolean;
  /** Classes extras no contêiner. */
  className?: string;
  /** Classes extras na caixa desenhada. */
  boxClassName?: string;
  ref?: Ref<HTMLInputElement>;
};

const BOX: Record<CheckboxSize, string> = {
  sm: "size-4 rounded-[calc(var(--reluz-radius)-6px)]",
  md: "size-[18px] rounded-[calc(var(--reluz-radius)-5px)]",
};
const TEXT: Record<CheckboxSize, string> = {
  sm: "text-[13px] leading-4",
  md: "text-sm leading-[18px]",
};

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

export function Checkbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  label,
  description,
  size = "md",
  invalid,
  className,
  boxClassName,
  disabled,
  id,
  ref,
  "aria-describedby": describedByProp,
  "aria-invalid": ariaInvalid,
  ...rest
}: CheckboxProps) {
  const reduce = useReducedMotion() ?? false;
  const autoId = useId();
  const inputId = id ?? `${autoId}-checkbox`;
  const descId = `${inputId}-desc`;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const controlled = checked !== undefined;
  const [inner, setInner] = useState<CheckedState>(defaultChecked);
  const state: CheckedState = controlled ? checked : inner;
  const isMixed = state === "indeterminate";
  const isOn = state === true;
  const isInvalid = invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false");

  const attach = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      setRef(ref, node);
    },
    [ref],
  );

  // a propriedade `indeterminate` só existe no DOM, não é atributo
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = isMixed;
  }, [isMixed]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    // indeterminado clicado = marcado; senão, o contrário do estado atual
    const next = isMixed ? true : e.target.checked;
    if (!controlled) setInner(next);
    onCheckedChange?.(next);
    onChange?.(e);
  };

  const describedBy = [describedByProp, description != null ? descId : undefined].filter(Boolean).join(" ") || undefined;
  const filled = isOn || isMixed;
  const t = reduce ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      data-disabled={disabled ? "" : undefined}
      className={["inline-flex items-start gap-2.5 text-reluz-fg", disabled ? "opacity-50" : "", className ?? ""].join(" ")}
    >
      <span className="relative inline-flex shrink-0">
        <input
          {...rest}
          ref={attach}
          id={inputId}
          type="checkbox"
          checked={isOn}
          onChange={handleChange}
          disabled={disabled}
          aria-checked={isMixed ? "mixed" : undefined}
          aria-invalid={isInvalid ? true : undefined}
          aria-describedby={describedBy}
          className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
        />
        <span
          aria-hidden
          className={[
            "pointer-events-none grid place-items-center border shadow-reluz",
            "transition-[background-color,border-color,box-shadow,transform] duration-150 ease-out",
            "peer-hover:border-reluz-muted peer-active:scale-90 motion-reduce:peer-active:scale-100",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-reluz-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-reluz-bg",
            filled ? "border-reluz-accent bg-reluz-accent text-reluz-accent-fg" : "border-reluz-border bg-reluz-bg text-reluz-accent-fg",
            isInvalid ? "!border-reluz-danger peer-focus-visible:ring-reluz-danger" : "",
            isInvalid && filled ? "!bg-reluz-danger" : "",
            BOX[size],
            boxClassName ?? "",
          ].join(" ")}
        >
          <svg viewBox="0 0 16 16" className="size-full" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <motion.path
              d="M3.75 8.5l3 3 5.5-6.5"
              initial={false}
              animate={{ pathLength: isOn ? 1 : 0, opacity: isOn ? 1 : 0 }}
              transition={t}
            />
            <motion.path
              d="M4.5 8h7"
              initial={false}
              animate={{ pathLength: isMixed ? 1 : 0, opacity: isMixed ? 1 : 0 }}
              transition={t}
            />
          </svg>
        </span>
      </span>
      {(label != null || description != null) && (
        <span className="flex min-w-0 flex-col gap-0.5">
          {label != null && (
            <label
              htmlFor={inputId}
              className={["select-none font-medium", TEXT[size], disabled ? "cursor-not-allowed" : "cursor-pointer"].join(" ")}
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
