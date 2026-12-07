"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

export type GooeySearchProps = {
  /** Altura da barra em px; tudo escala junto. */
  size?: number;
  /** Número da pílula de resultados. */
  count?: number | string;
  /** Rótulo depois do número. */
  resultsLabel?: string;
  /** Filtro ativo, mostrado depois do separador. */
  filter?: string;
  /** Textos de espera que rolam enquanto o campo está vazio. */
  placeholders?: string[];
  /** "dark" = barra escura para fundo claro; "light" = barra clara para fundo escuro. */
  tone?: "dark" | "light";
  /** Repete sozinho: passa o mouse, abre, digita e fecha. */
  auto?: boolean;
  /** Começa aberta. */
  defaultOpen?: boolean;
  /** Chamado a cada tecla com o texto da busca. */
  onQueryChange?: (query: string) => void;
  /** Chamado no Enter. */
  onSubmit?: (query: string) => void;
  className?: string;
  style?: CSSProperties;
};

const TONES = {
  dark: { blob: "#111214", fg: "#ffffff", muted: "#85858c", line: "rgba(255,255,255,0.3)" },
  light: { blob: "#f4f4f2", fg: "#111214", muted: "#7c7c83", line: "rgba(0,0,0,0.22)" },
};

const DEFAULT_PLACEHOLDERS = ["Buscar...", "Digite algo...", "Ache qualquer coisa..."];
const AUTO_TEXT = "tênis de corrida";
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function Magnifier({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="10.5" cy="10.5" r="6" stroke={color} strokeWidth="2.6" />
      <path d="m15.2 15.2 4.6 4.6" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Quatro laços que giram devagar e respiram fora de fase. */
function Flower({ size, color, still }: { size: number; color: string; still: boolean }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="-12 -12 24 24"
      fill="none"
      aria-hidden
      animate={still ? undefined : { rotate: 360 }}
      transition={{ duration: 7, ease: "linear", repeat: Infinity }}
    >
      {[0, 90, 180, 270].map((deg, i) => (
        <motion.ellipse
          key={deg}
          cx="4.6"
          cy="0"
          rx="4.4"
          ry="2.3"
          stroke={color}
          strokeWidth="2.1"
          transform={`rotate(${deg})`}
          animate={still ? undefined : { rx: [4.4, 3.4, 4.4], ry: [2.3, 2.9, 2.3] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 }}
        />
      ))}
    </motion.svg>
  );
}

export function GooeySearch({
  size = 44,
  count = 16,
  resultsLabel = "resultados",
  filter = "Tênis",
  placeholders = DEFAULT_PLACEHOLDERS,
  tone = "dark",
  auto = false,
  defaultOpen = false,
  onQueryChange,
  onSubmit,
  className,
  style,
}: GooeySearchProps) {
  const reduce = useReducedMotion() ?? false;
  const c = TONES[tone];
  const [avail, setAvail] = useState(Infinity); // largura útil do container pai
  const [ratio, setRatio] = useState(5.4); // largura da pílula ÷ altura, medida no cliente
  // em container estreito, tudo encolhe junto para a barra aberta (círculo + campo mínimo + pílula) caber
  const s = Math.min(size, avail / (4.1 + ratio));
  const pw = s * ratio;
  const gap = s * 0.27; // vão entre círculo e pílula, fechado

  const [open, setOpen] = useState(defaultOpen);
  const [hover, setHover] = useState(false);
  const [query, setQuery] = useState("");
  const [ph, setPh] = useState(0);
  // campo encolhe em telas estreitas para a barra aberta caber no pai
  const fw = Math.max(s * 3, Math.min(s * 4.5, avail - s - pw - 4));

  const rootRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const filterId = `goo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  // Uma mola só (p) dirige a abertura; h é a gotinha do hover.
  const p = useMotionValue(defaultOpen ? 1 : 0);
  const h = useMotionValue(0);
  const sMV = useMotionValue(s);
  const gMV = useMotionValue(gap);
  const fMV = useMotionValue(fw);
  const pwMV = useMotionValue(pw);

  const sRef = useRef(s);
  useIsoLayoutEffect(() => {
    sRef.current = s;
  });

  useIsoLayoutEffect(() => {
    const el = pillRef.current;
    if (!el) return;
    const parent = rootRef.current?.parentElement;
    const measure = () => {
      setRatio(el.offsetWidth / sRef.current);
      if (parent) setAvail(parent.clientWidth - parseFloat(getComputedStyle(parent).paddingLeft) - parseFloat(getComputedStyle(parent).paddingRight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (parent) ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    sMV.set(s);
    gMV.set(gap);
    fMV.set(fw);
    pwMV.set(pw);
  }, [sMV, gMV, fMV, pwMV, s, gap, fw, pw]);

  useEffect(() => {
    const ctl = animate(p, open ? 1 : 0, reduce ? { duration: 0 } : { type: "spring", stiffness: 210, damping: 22, mass: 0.9 });
    return () => ctl.stop();
  }, [open, p, reduce]);

  useEffect(() => {
    const ctl = animate(h, hover && !open ? 1 : 0, reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 18 });
    return () => ctl.stop();
  }, [hover, open, h, reduce]);

  // placeholder rola sozinho enquanto o campo está aberto e vazio
  useEffect(() => {
    if (!open || query || placeholders.length < 2) return;
    const t = setInterval(() => setPh((i) => (i + 1) % placeholders.length), 2200);
    return () => clearInterval(t);
  }, [open, query, placeholders.length]);

  // modo automático: hover → abre → digita → fecha, em loop (sem roubar o foco da página)
  useEffect(() => {
    if (!auto) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(() => !cancelled && fn(), ms));
    const run = () => {
      at(500, () => setHover(true));
      at(1100, () => setOpen(true));
      [...AUTO_TEXT].forEach((_, i) => at(2600 + i * 75, () => setQuery(AUTO_TEXT.slice(0, i + 1))));
      const end = 2600 + AUTO_TEXT.length * 75 + 1400;
      at(end, () => {
        setQuery("");
        setOpen(false);
        setHover(false);
      });
      at(end + 1600, run);
    };
    run();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [auto]);

  // fecha ao clicar fora, se não houver texto
  useEffect(() => {
    if (!open || auto) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node) && !inputRef.current?.value) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, auto]);

  const aW = useTransform([p, sMV, fMV], ([v, ss, ff]: number[]) => ss + (ff + ss * 1.4) * v);
  const bX = useTransform([p, sMV, gMV, fMV], ([v, ss, gg, ff]: number[]) => ss + gg * (1 - v) + ff * v);
  const totalW = useTransform([bX, pwMV], ([x, w]: number[]) => x + w);
  const fieldW = useTransform([p, fMV], ([v, ff]: number[]) => Math.max(0, ff * v));
  const fieldOpacity = useTransform(p, [0.25, 0.8], [0, 1]);
  const divider = useTransform(p, [0.6, 1], [0, 1]);
  const dropX = useTransform([h, sMV, gMV], ([v, ss]: number[]) => ss * 0.5 + ss * 0.46 * v - ss * 0.17);

  const setText = (q: string) => {
    setQuery(q);
    onQueryChange?.(q);
  };

  const toggle = () => {
    if (open) {
      setOpen(false);
      setText("");
      return;
    }
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  };

  const pad = s * 0.6; // folga para o filtro não cortar a gota
  const font = s * 0.42;

  return (
    <motion.div
      ref={rootRef}
      role="search"
      className={className}
      style={{ position: "relative", height: s, width: totalW, color: c.fg, ...style }}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <filter id={filterId} x="-20%" y="-50%" width="140%" height="200%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation={s * 0.11} result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
        </filter>
      </svg>

      {/* camada líquida: só formas, borradas e cortadas no limiar */}
      <div aria-hidden style={{ position: "absolute", inset: -pad, filter: `url(#${filterId})`, pointerEvents: "none" }}>
        <motion.div style={{ position: "absolute", left: pad, top: pad, height: s, width: aW, borderRadius: s / 2, background: c.blob }} />
        <motion.div
          style={{
            position: "absolute",
            left: pad,
            top: pad + s * 0.33,
            x: dropX,
            width: s * 0.34,
            height: s * 0.34,
            borderRadius: "50%",
            background: c.blob,
          }}
        />
        <motion.div style={{ position: "absolute", left: pad, top: pad, x: bX, height: s, width: pw, borderRadius: s / 2, background: c.blob }} />
      </div>

      {/* lupa ↔ flor */}
      <button
        type="button"
        onClick={toggle}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        aria-label={open ? "Fechar busca" : "Abrir busca"}
        aria-expanded={open}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: s,
          height: s,
          display: "grid",
          placeItems: "center",
          borderRadius: "50%",
          background: "transparent",
          border: 0,
          padding: 0,
          cursor: "pointer",
          color: c.fg,
          outlineOffset: 2,
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={open ? "flower" : "glass"}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: open ? -140 : 90 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: open ? 90 : -140 }}
            transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 300, damping: 20 }}
            style={{ display: "grid", placeItems: "center" }}
          >
            {open ? <Flower size={s * 0.52} color={c.fg} still={reduce} /> : <Magnifier size={s * 0.5} color={c.fg} />}
          </motion.span>
        </AnimatePresence>
      </button>

      {/* campo */}
      <motion.div
        style={{ position: "absolute", left: s * 0.92, top: 0, height: s, width: fieldW, opacity: fieldOpacity, overflow: "hidden" }}
      >
        <div style={{ position: "relative", width: fw, height: s }}>
          <AnimatePresence initial={false}>
            {!query && (
              <motion.span
                key={ph}
                aria-hidden
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: s * 0.4, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -s * 0.4, filter: "blur(2px)" }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  lineHeight: `${s}px`,
                  fontSize: s * 0.37,
                  color: c.muted,
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                }}
              >
                {placeholders[ph % placeholders.length]}
              </motion.span>
            )}
          </AnimatePresence>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setText("");
                setOpen(false);
              } else if (e.key === "Enter") onSubmit?.(query);
            }}
            tabIndex={open ? 0 : -1}
            aria-label="Buscar"
            spellCheck={false}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: fw - s * 0.95,
              height: s,
              padding: 0,
              border: 0,
              outline: "none",
              background: "transparent",
              color: c.fg,
              caretColor: c.fg,
              fontSize: s * 0.37,
              fontFamily: "inherit",
            }}
          />
          <button
            type="button"
            aria-label="Limpar"
            tabIndex={open ? 0 : -1}
            onClick={() => {
              setText("");
              inputRef.current?.focus({ preventScroll: true });
            }}
            style={{
              position: "absolute",
              left: fw - s * 0.76,
              top: s * 0.25,
              width: s * 0.5,
              height: s * 0.5,
              display: "grid",
              placeItems: "center",
              border: 0,
              padding: 0,
              background: "transparent",
              color: c.muted,
              cursor: "pointer",
            }}
          >
            <svg width={s * 0.3} height={s * 0.3} viewBox="0 0 12 12" aria-hidden>
              <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </motion.div>

      {/* separador que aparece quando campo e pílula viram uma barra só */}
      <motion.span
        aria-hidden
        style={{ position: "absolute", top: s * 0.25, left: 0, x: bX, width: 1, height: s * 0.5, background: c.line, opacity: divider }}
      />

      {/* pílula de resultados */}
      <motion.div
        ref={pillRef}
        aria-live="polite"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          x: bX,
          height: s,
          display: "inline-flex",
          alignItems: "center",
          whiteSpace: "nowrap",
          paddingLeft: s * 0.43,
          paddingRight: s * 0.4,
          fontSize: font,
        }}
      >
        <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{count}</span>
        <span style={{ fontWeight: 700, color: c.muted, marginLeft: s * 0.14 }}>{resultsLabel}</span>
        {filter ? (
          <>
            <span aria-hidden style={{ width: 1, height: s * 0.5, background: c.line, marginLeft: s * 0.43, marginRight: s * 0.35 }} />
            <span style={{ fontWeight: 500 }}>{filter}</span>
          </>
        ) : null}
      </motion.div>
    </motion.div>
  );
}
