"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type SelectSize = "sm" | "md" | "lg";

export type SelectOptionItem = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectGroupItem = {
  label: string;
  options: SelectOptionItem[];
};

export type SelectItem = SelectOptionItem | SelectGroupItem;

export type SelectProps = {
  /** Opções soltas e/ou grupos com rótulo. */
  options: SelectItem[];
  /** Valor selecionado (controlado). */
  value?: string;
  /** Valor inicial (não controlado). */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  /** Texto do gatilho quando não há seleção. */
  placeholder?: string;
  /** Nome do campo no <form> (vai num input oculto). */
  name?: string;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  /** Estado de erro: borda vermelha e aria-invalid. */
  invalid?: boolean;
  /** 32, 36 ou 40px de altura. */
  size?: SelectSize;
  /** Altura máxima da lista em px; passou disso, rola por dentro. */
  maxListHeight?: number;
  className?: string;
  /** Classes extras na lista flutuante. */
  listClassName?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  ref?: Ref<HTMLButtonElement>;
};

type Flat = SelectOptionItem & { index: number };
type Row =
  | { kind: "option"; option: Flat }
  | { kind: "group"; label: string; key: string; options: Flat[] };
type Pos = { top: number; left: number; width: number; maxHeight: number; placement: "top" | "bottom" };

const TRIGGER_SIZES: Record<SelectSize, string> = {
  sm: "h-8 px-2.5 text-[13px]",
  md: "h-9 px-3 text-sm",
  lg: "h-10 px-3 text-sm",
};
const OPTION_HEIGHT: Record<SelectSize, number> = { sm: 28, md: 32, lg: 36 };
const OPTION_SIZES: Record<SelectSize, string> = {
  sm: "h-7 text-[13px]",
  md: "h-8 text-sm",
  lg: "h-9 text-sm",
};
const GROUP_LABEL_HEIGHT = 26;
const LIST_CHROME = 10; // padding 4+4 e borda 1+1
const GAP = 6;
const EDGE = 8;

function isGroup(item: SelectItem): item is SelectGroupItem {
  return "options" in item;
}

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

const noopSubscribe = () => () => {};

export function Select({
  options,
  value,
  defaultValue = "",
  onValueChange,
  onOpenChange,
  placeholder = "Selecione…",
  name,
  id,
  required,
  disabled,
  invalid,
  size = "md",
  maxListHeight = 288,
  className,
  listClassName,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ref,
}: SelectProps) {
  const reactId = useId();
  const listId = `${reactId}-list`;
  const optionId = (i: number) => `${reactId}-opt-${i}`;
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const reduce = useReducedMotion();

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typeBuffer = useRef({ text: "", timer: 0 });

  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = controlled ? value : inner;

  const [open, setOpenState] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState<Pos | null>(null);
  const [darkScope, setDarkScope] = useState(false);

  const { rows, flat } = useMemo(() => {
    const flatList: Flat[] = [];
    const out: Row[] = [];
    options.forEach((item, gi) => {
      if (isGroup(item)) {
        const opts = item.options.map((o) => {
          const f = { ...o, index: flatList.length };
          flatList.push(f);
          return f;
        });
        out.push({ kind: "group", label: item.label, key: `g${gi}`, options: opts });
      } else {
        const f = { ...item, index: flatList.length };
        flatList.push(f);
        out.push({ kind: "option", option: f });
      }
    });
    return { rows: out, flat: flatList };
  }, [options]);

  const groupCount = rows.filter((r) => r.kind === "group").length;
  const selectedIndex = flat.findIndex((o) => o.value === current);
  const selected = selectedIndex >= 0 ? flat[selectedIndex] : undefined;

  const setOpen = useCallback(
    (next: boolean) => {
      setOpenState(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  const compute = useCallback(
    (natural: number): Pos | null => {
      const t = triggerRef.current;
      if (!t) return null;
      const r = t.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const below = vh - r.bottom - GAP - EDGE;
      const above = r.top - GAP - EDGE;
      const placement: "top" | "bottom" = natural <= below || below >= above ? "bottom" : "top";
      const room = placement === "bottom" ? below : above;
      const maxHeight = Math.max(OPTION_HEIGHT[size] + LIST_CHROME, Math.min(maxListHeight, room));
      const height = Math.min(natural, maxHeight);
      const top = placement === "bottom" ? r.bottom + GAP : r.top - GAP - height;
      const left = Math.min(Math.max(r.left, EDGE), Math.max(EDGE, vw - r.width - EDGE));
      return { top, left, width: r.width, maxHeight, placement };
    },
    [size, maxListHeight],
  );

  const estimate = useCallback(
    () => flat.length * OPTION_HEIGHT[size] + groupCount * GROUP_LABEL_HEIGHT + LIST_CHROME,
    [flat.length, groupCount, size],
  );

  const firstEnabled = useCallback(() => flat.findIndex((o) => !o.disabled), [flat]);
  const lastEnabled = useCallback(() => {
    for (let i = flat.length - 1; i >= 0; i--) if (!flat[i].disabled) return i;
    return -1;
  }, [flat]);
  const step = useCallback(
    (from: number, dir: 1 | -1) => {
      for (let i = from + dir; i >= 0 && i < flat.length; i += dir) if (!flat[i].disabled) return i;
      return from;
    },
    [flat],
  );

  const show = useCallback(
    (target: "selected" | "first" | "last" | "pointer" = "selected") => {
      if (disabled || open) return;
      let a = -1;
      if (target === "first") a = firstEnabled();
      else if (target === "last") a = lastEnabled();
      else if (selectedIndex >= 0 && !flat[selectedIndex].disabled) a = selectedIndex;
      else if (target === "selected") a = firstEnabled();
      setActive(a);
      setDarkScope(!!triggerRef.current?.closest(".dark"));
      setPos(compute(estimate()));
      setOpen(true);
    },
    [disabled, open, firstEnabled, lastEnabled, selectedIndex, flat, compute, estimate, setOpen],
  );

  const hide = useCallback(() => {
    if (open) setOpen(false);
  }, [open, setOpen]);

  const commit = useCallback(
    (i: number) => {
      const opt = flat[i];
      if (!opt || opt.disabled) return;
      if (!controlled) setInner(opt.value);
      if (opt.value !== current) onValueChange?.(opt.value);
      setOpen(false);
    },
    [flat, controlled, current, onValueChange, setOpen],
  );

  // medida real da lista (a estimativa pode errar por poucos px) e reposicionamento
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const l = listRef.current;
      const next = compute(l ? l.scrollHeight + 2 : estimate());
      if (!next) return;
      setPos((p) =>
        p &&
        Math.abs(p.top - next.top) < 0.5 &&
        Math.abs(p.left - next.left) < 0.5 &&
        Math.abs(p.width - next.width) < 0.5 &&
        Math.abs(p.maxHeight - next.maxHeight) < 0.5 &&
        p.placement === next.placement
          ? p
          : next,
      );
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, compute, estimate]);

  // clique fora fecha
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (triggerRef.current?.contains(n) || listRef.current?.contains(n)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, setOpen]);

  // mantém a opção ativa visível ao navegar pelo teclado
  useEffect(() => {
    if (!open || active < 0) return;
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  // reset do <form> nativo devolve o defaultValue
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form || controlled) return;
    const onReset = () => setInner(defaultValue);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [controlled, defaultValue, name]);

  useEffect(() => {
    const buf = typeBuffer.current;
    return () => window.clearTimeout(buf.timer);
  }, []);

  const typeahead = (char: string, from: number): number => {
    const buf = typeBuffer.current;
    window.clearTimeout(buf.timer);
    buf.text += char.toLowerCase();
    buf.timer = window.setTimeout(() => {
      buf.text = "";
    }, 500);
    const repeated = buf.text.split("").every((c) => c === buf.text[0]);
    const needle = repeated ? buf.text[0] : buf.text;
    const start = repeated ? from + 1 : Math.max(from, 0);
    for (let n = 0; n < flat.length; n++) {
      const i = (start + n + flat.length) % flat.length;
      if (!flat[i].disabled && flat[i].label.toLowerCase().startsWith(needle)) return i;
    }
    return -1;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || e.nativeEvent.isComposing) return;
    const k = e.key;
    const printable = k.length === 1 && k !== " " && !e.ctrlKey && !e.metaKey && !e.altKey;

    if (!open) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") {
        e.preventDefault();
        show("selected");
      } else if (k === "Home") {
        e.preventDefault();
        show("first");
      } else if (k === "End") {
        e.preventDefault();
        show("last");
      } else if (printable) {
        e.preventDefault();
        const hit = typeahead(k, selectedIndex);
        if (hit >= 0) {
          show("selected");
          setActive(hit);
        }
      }
      return;
    }

    switch (k) {
      case "ArrowDown":
        e.preventDefault();
        if (e.altKey) break;
        setActive((a) => (a < 0 ? firstEnabled() : step(a, 1)));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (e.altKey) {
          if (active >= 0) commit(active);
          else hide();
          break;
        }
        setActive((a) => (a < 0 ? lastEnabled() : step(a, -1)));
        break;
      case "Home":
        e.preventDefault();
        setActive(firstEnabled());
        break;
      case "End":
        e.preventDefault();
        setActive(lastEnabled());
        break;
      case "PageDown":
        e.preventDefault();
        setActive((a) => {
          let n = a < 0 ? firstEnabled() : a;
          for (let i = 0; i < 10; i++) n = step(n, 1);
          return n;
        });
        break;
      case "PageUp":
        e.preventDefault();
        setActive((a) => {
          let n = a < 0 ? firstEnabled() : a;
          for (let i = 0; i < 10; i++) n = step(n, -1);
          return n;
        });
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (active >= 0) commit(active);
        else hide();
        break;
      case "Escape":
        e.preventDefault();
        hide();
        break;
      case "Tab":
        // APG: Tab confirma a opção ativa e segue o foco normalmente
        if (active >= 0) commit(active);
        else hide();
        break;
      default:
        if (printable) {
          e.preventDefault();
          const hit = typeahead(k, active);
          if (hit >= 0) setActive(hit);
        }
    }
  };

  const bottom = pos?.placement !== "top";

  const renderOption = (o: Flat) => {
    const isSelected = o.index === selectedIndex;
    return (
      <div
        key={o.index}
        id={optionId(o.index)}
        role="option"
        aria-selected={isSelected}
        aria-disabled={o.disabled || undefined}
        data-active={o.index === active ? "" : undefined}
        onPointerMove={() => {
          if (!o.disabled && active !== o.index) setActive(o.index);
        }}
        onClick={() => {
          if (o.disabled) return;
          commit(o.index);
          triggerRef.current?.focus();
        }}
        className={[
          "relative flex w-full cursor-default select-none items-center rounded-[calc(var(--reluz-radius)-4px)] pl-2.5 pr-8",
          OPTION_SIZES[size],
          "data-[active]:bg-reluz-subtle",
          isSelected ? "font-medium" : "",
          o.disabled ? "cursor-not-allowed opacity-50" : "",
        ].join(" ")}
      >
        <span className="truncate">{o.label}</span>
        {isSelected && (
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="absolute right-2.5 size-4 text-reluz-fg"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <motion.path
              d="M3.5 8.5 6.5 11.5 12.5 4.5"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.22, delay: 0.06, ease: "easeOut" }}
            />
          </svg>
        )}
      </div>
    );
  };

  const list = (
    <AnimatePresence>
      {open && pos && (
        <motion.div
          key="list"
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          tabIndex={-1}
          initial={{ opacity: 0, scale: reduce ? 1 : 0.96, y: reduce ? 0 : bottom ? -4 : 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: reduce ? 1 : 0.98, transition: { duration: 0.1, ease: "easeOut" } }}
          transition={{
            opacity: { duration: 0.14, ease: "easeOut" },
            default: { type: "spring", stiffness: 520, damping: 36, mass: 0.7 },
          }}
          onPointerDown={(e) => e.preventDefault()}
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            width: pos.width,
            maxHeight: pos.maxHeight,
            zIndex: 60,
            transformOrigin: bottom ? "top center" : "bottom center",
          }}
          className={[
            darkScope ? "dark" : "",
            "overflow-y-auto overscroll-contain rounded-reluz border border-reluz-border bg-reluz-bg p-1 text-reluz-fg shadow-reluz-lg outline-none",
            listClassName ?? "",
          ].join(" ")}
        >
          {rows.map((row) =>
            row.kind === "option" ? (
              renderOption(row.option)
            ) : (
              <div key={row.key} role="group" aria-labelledby={`${reactId}-${row.key}`} className="[&:not(:first-child)]:mt-1">
                <div
                  id={`${reactId}-${row.key}`}
                  style={{ height: GROUP_LABEL_HEIGHT }}
                  className="flex items-end px-2.5 pb-1 text-xs font-medium text-reluz-muted"
                >
                  {row.label}
                </div>
                {row.options.map(renderOption)}
              </div>
            ),
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="relative w-full">
      <button
        type="button"
        ref={(node) => {
          triggerRef.current = node;
          setRef(ref, node);
        }}
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid ? true : undefined}
        aria-required={required || undefined}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        data-open={open ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
        onClick={() => (open ? hide() : show("pointer"))}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => {
          if (e.key === " ") e.preventDefault(); // evita o clique sintético do Espaço
        }}
        onBlur={hide}
        className={[
          "flex w-full min-w-0 items-center justify-between gap-2 rounded-reluz border border-reluz-border bg-reluz-bg text-left text-reluz-fg shadow-reluz outline-none",
          "transition-[border-color,box-shadow] duration-200 ease-out",
          "hover:border-reluz-muted/60 focus-visible:border-reluz-ring focus-visible:ring-[3px] focus-visible:ring-reluz-ring/20",
          "data-[open]:border-reluz-ring data-[open]:ring-[3px] data-[open]:ring-reluz-ring/20",
          "data-[invalid]:border-reluz-danger data-[invalid]:focus-visible:ring-reluz-danger/25 data-[invalid]:data-[open]:ring-reluz-danger/25",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          TRIGGER_SIZES[size],
          className ?? "",
        ].join(" ")}
      >
        <span className={["truncate", selected ? "" : "text-reluz-muted"].join(" ")}>
          {selected ? selected.label : placeholder}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={[
            "size-4 shrink-0 text-reluz-muted transition-transform duration-200 ease-out",
            open ? "rotate-180" : "",
          ].join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {name !== undefined &&
        (required ? (
          // campo de texto invisível: deixa o required nativo do <form> funcionar
          <input
            ref={inputRef}
            type="text"
            name={name}
            value={current}
            required
            disabled={disabled}
            tabIndex={-1}
            aria-hidden
            readOnly
            onFocus={() => triggerRef.current?.focus()}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          />
        ) : (
          <input ref={inputRef} type="hidden" name={name} value={current} disabled={disabled} />
        ))}
      {mounted && createPortal(list, document.body)}
    </div>
  );
}
