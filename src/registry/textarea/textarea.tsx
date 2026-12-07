"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Ref,
  type TextareaHTMLAttributes,
} from "react";

export type TextareaSize = "sm" | "md" | "lg";
export type TextareaResize = "none" | "vertical" | "horizontal" | "both";

export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size"> & {
  /** Tipografia e respiro: sm 13px, md e lg 14px. A altura de uma linha segue 32/36/40px. */
  size?: TextareaSize;
  /** Estado de erro: borda vermelha e aria-invalid. */
  invalid?: boolean;
  /** Cresce e encolhe junto com o texto, entre minRows e maxRows. */
  autoResize?: boolean;
  /** Mínimo de linhas com autoResize. */
  minRows?: number;
  /** Máximo de linhas com autoResize; passou disso, rola por dentro. Sem valor, não há teto. */
  maxRows?: number;
  /** Alça de redimensionar. Com autoResize a vertical some, porque a altura é do texto. */
  resize?: TextareaResize;
  /** Mostra o contador de caracteres. Padrão: ligado quando há maxLength. */
  showCount?: boolean;
  /** Textos do contador e dos avisos para leitores de tela. */
  labels?: {
    count?: (length: number, max: number | undefined) => string;
    remaining?: (left: number) => string;
    limit?: (max: number) => string;
  };
  /** Classes extras no <textarea> (a caixa com borda). */
  className?: string;
  /** Classes extras no contêiner que envolve o campo e o contador. */
  wrapperClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

const SIZES: Record<TextareaSize, string> = {
  sm: "min-h-8 px-2.5 py-[7px] text-[13px] leading-[18px]",
  md: "min-h-9 px-3 py-2 text-sm leading-5",
  lg: "min-h-10 px-3 py-2.5 text-sm leading-5",
};

const RESIZE: Record<TextareaResize, string> = {
  none: "resize-none",
  vertical: "resize-y",
  horizontal: "resize-x",
  both: "resize",
};

const DEFAULT_LABELS = {
  count: (length: number, max: number | undefined) =>
    max === undefined ? `${length} ${length === 1 ? "caractere" : "caracteres"}` : `${length} de ${max} caracteres`,
  remaining: (left: number) => `Restam ${left} ${left === 1 ? "caractere" : "caracteres"}`,
  limit: (max: number) => `Limite de ${max} caracteres atingido`,
};

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

export function Textarea({
  size = "md",
  invalid,
  autoResize = false,
  minRows = 2,
  maxRows,
  resize = "vertical",
  showCount,
  labels,
  className,
  wrapperClassName,
  rows = 3,
  maxLength,
  disabled,
  readOnly,
  value,
  defaultValue,
  onChange,
  ref,
  "aria-invalid": ariaInvalid,
  "aria-describedby": describedBy,
  ...rest
}: TextareaProps) {
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const counterId = useId();
  const controlled = value !== undefined;
  const [innerLength, setInnerLength] = useState(() => String(defaultValue ?? "").length);
  const length = controlled ? String(value ?? "").length : innerLength;

  const isInvalid = invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false");
  const counting = showCount ?? maxLength !== undefined;
  const t = { ...DEFAULT_LABELS, ...labels };

  const attach = useCallback(
    (node: HTMLTextAreaElement | null) => {
      areaRef.current = node;
      setRef(ref, node);
    },
    [ref],
  );

  const fit = useCallback(() => {
    const el = areaRef.current;
    if (!el || !autoResize) return;
    el.style.height = "auto";
    const cs = getComputedStyle(el);
    const fontSize = parseFloat(cs.fontSize) || 14;
    const lh = parseFloat(cs.lineHeight) || fontSize * 1.4;
    const chrome =
      (parseFloat(cs.paddingTop) || 0) +
      (parseFloat(cs.paddingBottom) || 0) +
      (parseFloat(cs.borderTopWidth) || 0) +
      (parseFloat(cs.borderBottomWidth) || 0);
    const border = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    const min = Math.max(1, minRows) * lh + chrome;
    const max = maxRows !== undefined ? Math.max(maxRows, minRows) * lh + chrome : Infinity;
    const wanted = el.scrollHeight + border;
    el.style.height = `${Math.min(Math.max(wanted, min), max)}px`;
    el.style.overflowY = wanted > max ? "auto" : "hidden";
  }, [autoResize, minRows, maxRows]);

  useLayoutEffect(() => {
    fit();
  }, [fit, value, size]);

  // largura mudou (janela, contêiner) → quebra de linha diferente → altura diferente
  useEffect(() => {
    const el = areaRef.current;
    if (!el || !autoResize || typeof ResizeObserver === "undefined") return;
    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [autoResize, fit]);

  // reset do <form> nativo devolve o defaultValue sem disparar onChange
  useEffect(() => {
    const form = areaRef.current?.form;
    if (!form) return;
    const onReset = () => {
      window.setTimeout(() => {
        setInnerLength(areaRef.current?.value.length ?? 0);
        fit();
      }, 0);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [fit]);

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    if (!controlled) setInnerLength(e.target.value.length);
    fit();
    onChange?.(e);
  };

  // aviso falado só em dois pontos (10% restantes e limite), para não narrar cada tecla
  const left = maxLength !== undefined ? maxLength - length : undefined;
  const warnAt = maxLength !== undefined ? Math.max(1, Math.ceil(maxLength * 0.1)) : 0;
  const announce =
    maxLength === undefined || left === undefined
      ? ""
      : left <= 0
        ? t.limit(maxLength)
        : left === warnAt
          ? t.remaining(left)
          : "";
  const nearLimit = left !== undefined && left <= warnAt;
  const overLimit = left !== undefined && left < 0;

  const effectiveResize: TextareaResize = autoResize
    ? resize === "both"
      ? "horizontal"
      : resize === "vertical"
        ? "none"
        : resize
    : resize;

  const describedIds = [describedBy, counting ? counterId : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <div
      data-disabled={disabled ? "" : undefined}
      className={["flex w-full flex-col gap-1.5", wrapperClassName ?? ""].join(" ")}
    >
      <textarea
        {...rest}
        ref={attach}
        rows={autoResize ? minRows : rows}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={isInvalid ? true : undefined}
        aria-describedby={describedIds}
        data-invalid={isInvalid ? "" : undefined}
        className={[
          "block w-full min-w-0 rounded-reluz border border-reluz-border bg-reluz-bg text-reluz-fg shadow-reluz outline-none",
          "placeholder:text-reluz-muted",
          "transition-[border-color,box-shadow,background-color] duration-200 ease-out",
          "hover:border-reluz-muted/60 focus:border-reluz-ring focus:ring-[3px] focus:ring-reluz-ring/20",
          "data-[invalid]:border-reluz-danger data-[invalid]:focus:ring-reluz-danger/25",
          "read-only:bg-reluz-subtle read-only:cursor-default",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          SIZES[size],
          RESIZE[effectiveResize],
          autoResize ? "overflow-y-hidden" : "",
          className ?? "",
        ].join(" ")}
      />
      {counting && (
        <div className="flex justify-end">
          <span
            id={counterId}
            className={[
              "text-[13px] tabular-nums transition-colors duration-200",
              overLimit ? "text-reluz-danger" : nearLimit ? "text-reluz-warning" : "text-reluz-muted",
            ].join(" ")}
          >
            <span aria-hidden>{maxLength !== undefined ? `${length}/${maxLength}` : length}</span>
            <span className="sr-only">{t.count(length, maxLength)}</span>
          </span>
          <span role="status" aria-live="polite" className="sr-only">
            {announce}
          </span>
        </div>
      )}
    </div>
  );
}
