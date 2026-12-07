"use client";

import {
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type InputSize = "sm" | "md" | "lg";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> & {
  /** Altura e tipografia: sm 32px, md 36px, lg 40px. */
  size?: InputSize;
  /** Estado de erro: borda vermelha e aria-invalid. */
  invalid?: boolean;
  /** Adorno antes do texto: ícone, "R$"… */
  startAdornment?: ReactNode;
  /** Adorno depois do texto: ícone, sufixo ("kg", ".com.br")… */
  endAdornment?: ReactNode;
  /** Mostra um botão para limpar quando há texto. */
  clearable?: boolean;
  /** Chamado depois de limpar pelo botão. */
  onClear?: () => void;
  /** Em type="password", mostra o botão de revelar a senha. */
  passwordToggle?: boolean;
  /** Textos dos botões internos (leitores de tela e tooltip). */
  labels?: { clear?: string; show?: string; hide?: string };
  /** Classes extras no contêiner (a caixa com borda). */
  className?: string;
  /** Classes extras no <input>. */
  inputClassName?: string;
  ref?: Ref<HTMLInputElement>;
};

const SIZES: Record<InputSize, string> = {
  sm: "h-8 gap-2 px-2.5 text-[13px]",
  md: "h-9 gap-2 px-3 text-sm",
  lg: "h-10 gap-2.5 px-3 text-sm",
};

const SPRING = { type: "spring", stiffness: 520, damping: 34, mass: 0.6 } as const;

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

function EyeIcon({ off, animate }: { off: boolean; animate: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
      <motion.path
        d="M4 4l16 16"
        initial={false}
        animate={{ pathLength: off ? 1 : 0, opacity: off ? 1 : 0 }}
        transition={animate ? { duration: 0.2, ease: "easeOut" } : { duration: 0 }}
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

const ICON_BUTTON =
  "inline-flex size-6 shrink-0 items-center justify-center rounded-[calc(var(--reluz-radius)-4px)] text-reluz-muted outline-none transition-colors hover:bg-reluz-subtle hover:text-reluz-fg focus-visible:ring-2 focus-visible:ring-reluz-ring";

export function Input({
  size = "md",
  invalid,
  startAdornment,
  endAdornment,
  clearable = false,
  onClear,
  passwordToggle = true,
  labels,
  className,
  inputClassName,
  type = "text",
  disabled,
  readOnly,
  value,
  defaultValue,
  onChange,
  ref,
  "aria-invalid": ariaInvalid,
  ...rest
}: InputProps) {
  const reduce = useReducedMotion() ?? false;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [innerHasValue, setInnerHasValue] = useState(() => String(defaultValue ?? "").length > 0);

  const controlled = value !== undefined;
  const hasValue = controlled ? String(value ?? "").length > 0 : innerHasValue;
  const isPassword = type === "password";
  const showToggle = isPassword && passwordToggle && !disabled;
  const showClear = clearable && hasValue && !disabled && !readOnly;
  const isInvalid = invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false");

  const attach = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      setRef(ref, node);
    },
    [ref],
  );

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!controlled) setInnerHasValue(e.target.value.length > 0);
    onChange?.(e);
  };

  const clear = () => {
    const el = inputRef.current;
    if (!el) return;
    // dispara o onChange de verdade, controlado ou não
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(el, "");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.focus();
    onClear?.();
  };

  const focusInput = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest("input,button")) return;
    e.preventDefault();
    inputRef.current?.focus();
  };

  const pop = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, scale: 0.7 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.7 } };

  return (
    <div
      onMouseDown={focusInput}
      data-invalid={isInvalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={[
        "group/reluz-input flex w-full items-center rounded-reluz border border-reluz-border bg-reluz-bg text-reluz-fg shadow-reluz",
        "transition-[border-color,box-shadow,background-color] duration-200 ease-out",
        "hover:border-reluz-muted/60 has-[input:focus]:border-reluz-ring has-[input:focus]:ring-[3px] has-[input:focus]:ring-reluz-ring/20",
        "data-[invalid]:border-reluz-danger data-[invalid]:has-[input:focus]:ring-reluz-danger/25",
        readOnly ? "bg-reluz-subtle" : "",
        disabled ? "pointer-events-none opacity-50" : "",
        SIZES[size],
        className ?? "",
      ].join(" ")}
    >
      {startAdornment != null && (
        <span className="flex shrink-0 items-center text-reluz-muted [&_svg]:size-4">{startAdornment}</span>
      )}
      <input
        {...rest}
        ref={attach}
        type={isPassword && revealed ? "text" : type}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={isInvalid ? true : undefined}
        className={[
          "h-full min-w-0 flex-1 bg-transparent text-reluz-fg outline-none placeholder:text-reluz-muted",
          "[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",
          "disabled:cursor-not-allowed read-only:cursor-default",
          inputClassName ?? "",
        ].join(" ")}
      />
      <AnimatePresence initial={false}>
        {showClear && (
          <motion.button
            key="clear"
            type="button"
            aria-label={labels?.clear ?? "Limpar"}
            title={labels?.clear ?? "Limpar"}
            className={ICON_BUTTON}
            onClick={clear}
            {...pop}
            transition={reduce ? { duration: 0.12 } : SPRING}
          >
            <CloseIcon />
          </motion.button>
        )}
      </AnimatePresence>
      {showToggle && (
        <button
          type="button"
          aria-label={revealed ? (labels?.hide ?? "Ocultar senha") : (labels?.show ?? "Mostrar senha")}
          title={revealed ? (labels?.hide ?? "Ocultar senha") : (labels?.show ?? "Mostrar senha")}
          aria-pressed={revealed}
          className={ICON_BUTTON}
          onClick={() => setRevealed((v) => !v)}
        >
          <EyeIcon off={revealed} animate={!reduce} />
        </button>
      )}
      {endAdornment != null && (
        <span className="flex shrink-0 items-center text-reluz-muted [&_svg]:size-4">{endAdornment}</span>
      )}
    </div>
  );
}
