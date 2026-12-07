"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type RollingNumberProps = {
  /** Valor exibido. Em "percent", é o valor em pontos percentuais (12.5 = 12,5%). */
  value: number;
  /** Formato: número, moeda, porcentagem ou compacto (1,2 mi). */
  format?: "number" | "currency" | "percent" | "compact";
  /** Casas decimais. Padrão: 2 em moeda, 0 nos outros. */
  decimals?: number;
  /** Locale do Intl.NumberFormat. */
  locale?: string;
  /** Código da moeda, usado em "currency". */
  currency?: string;
  /** Rigidez da mola. Maior = rola mais rápido. */
  stiffness?: number;
  /** Tamanho máximo da fonte em px. Encolhe em telas estreitas. */
  size?: number;
  /** Texto fixo antes do número. */
  prefix?: string;
  /** Texto fixo depois do número. */
  suffix?: string;
  className?: string;
  style?: CSSProperties;
};

type Item = { key: string; kind: "digit" | "text"; value: string };

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const H = "1.2em";

function buildItems(parts: Intl.NumberFormatPart[]): Item[] {
  const items: Item[] = [];
  const intIdx = parts.findIndex((p) => p.type === "integer");
  // dígitos e separadores recebem chave pela distância até a vírgula: ao crescer, só entra um novo à esquerda
  let intDigitsLeft = 0;
  for (const p of parts) if (p.type === "integer") intDigitsLeft += p.value.replace(/\D/g, "").length;
  let fracPos = 0;
  let order = 0;
  parts.forEach((p, idx) => {
    if (p.type === "integer") {
      for (const ch of p.value) {
        if (/\d/.test(ch)) {
          intDigitsLeft -= 1;
          items.push({ key: `i${intDigitsLeft}`, kind: "digit", value: ch });
        } else items.push({ key: `g${intDigitsLeft}`, kind: "text", value: ch });
      }
    } else if (p.type === "group") {
      items.push({ key: `g${intDigitsLeft}`, kind: "text", value: p.value });
    } else if (p.type === "fraction") {
      for (const ch of p.value) items.push({ key: `f${fracPos++}`, kind: "digit", value: ch });
    } else {
      items.push({ key: `${idx < intIdx ? "b" : "a"}-${p.type}-${order++}`, kind: "text", value: p.value });
    }
  });
  return items;
}

function Digit({ value, reduced, stiffness }: { value: number; reduced: boolean; stiffness: number }) {
  return (
    <motion.span
      aria-hidden
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: "auto", opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.3, ease: [0.3, 0.7, 0.3, 1] }}
      style={{
        display: "inline-block",
        height: H,
        overflow: "hidden",
        maskImage: "linear-gradient(to bottom, transparent 0%, #000 16%, #000 84%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 16%, #000 84%, transparent 100%)",
      }}
    >
      <motion.span
        initial={{ y: "0%" }}
        animate={{ y: `${-value * 10}%` }}
        transition={reduced ? { duration: 0 } : { type: "spring", stiffness, damping: 2 * Math.sqrt(stiffness) * 0.8, mass: 1 }}
        style={{ display: "flex", flexDirection: "column", willChange: "transform" }}
      >
        {DIGITS.map((d) => (
          <span key={d} style={{ display: "block", height: H, lineHeight: H, textAlign: "center" }}>
            {d}
          </span>
        ))}
      </motion.span>
    </motion.span>
  );
}

export function RollingNumber({
  value,
  format = "number",
  decimals,
  locale = "pt-BR",
  currency = "BRL",
  stiffness = 110,
  size = 64,
  prefix,
  suffix,
  className,
  style,
}: RollingNumberProps) {
  const reduced = useReducedMotion() ?? false;
  const fd = decimals ?? (format === "currency" ? 2 : 0);

  const formatter = useMemo(() => {
    const fraction = { minimumFractionDigits: fd, maximumFractionDigits: fd };
    try {
      if (format === "currency") return new Intl.NumberFormat(locale, { style: "currency", currency, ...fraction });
      if (format === "percent") return new Intl.NumberFormat(locale, { style: "percent", ...fraction });
      if (format === "compact") return new Intl.NumberFormat(locale, { notation: "compact", ...fraction });
      return new Intl.NumberFormat(locale, fraction);
    } catch {
      return new Intl.NumberFormat("pt-BR", fraction);
    }
  }, [format, fd, locale, currency]);

  const shown = format === "percent" ? value / 100 : value;
  const parts = formatter.formatToParts(Number.isFinite(shown) ? shown : 0);
  const items = buildItems(parts);
  const label = `${prefix ?? ""}${formatter.format(Number.isFinite(shown) ? shown : 0)}${suffix ?? ""}`;
  const chars = (label.length + 1) * 0.62;
  const rootRef = useRef<HTMLSpanElement>(null);
  const [avail, setAvail] = useState<number | null>(null);

  useEffect(() => {
    const parent = rootRef.current?.parentElement;
    if (!parent) return;
    const measure = () => {
      const cs = getComputedStyle(parent);
      setAvail(parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  const fontSize = avail ? `${Math.min(size, avail / chars)}px` : `min(${size}px, calc((100vw - 3rem) / ${chars.toFixed(2)}))`;

  return (
    <span
      ref={rootRef}
      className={className}
      aria-live="polite"
      aria-atomic="true"
      style={{
        display: "inline-flex",
        alignItems: "center",
        whiteSpace: "pre",
        fontWeight: 600,
        letterSpacing: "-0.02em",
        fontVariantNumeric: "tabular-nums",
        fontSize,
        ...style,
      }}
    >
      <span className="sr-only">{label}</span>
      {prefix ? (
        <span aria-hidden style={{ opacity: 0.55, marginRight: "0.25em" }}>
          {prefix}
        </span>
      ) : null}
      <span aria-hidden style={{ display: "inline-flex", alignItems: "center" }}>
        <AnimatePresence initial={false}>
          {items.map((it) =>
            it.kind === "digit" ? (
              <Digit key={it.key} value={Number(it.value)} reduced={reduced} stiffness={stiffness} />
            ) : (
              <motion.span
                key={it.key}
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.3 }}
                style={{ display: "inline-block", overflow: "hidden", lineHeight: H }}
              >
                {it.value}
              </motion.span>
            ),
          )}
        </AnimatePresence>
      </span>
      {suffix ? (
        <span aria-hidden style={{ opacity: 0.55, marginLeft: "0.25em" }}>
          {suffix}
        </span>
      ) : null}
    </span>
  );
}
