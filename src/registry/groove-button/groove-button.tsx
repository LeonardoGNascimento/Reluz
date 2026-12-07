"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type FocusEvent, type PointerEvent } from "react";
import { animate, useMotionValue, useReducedMotion } from "motion/react";

export type GrooveButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Texto em repouso, branco sobre o metal. */
  label?: string;
  /** Texto que o preenchimento branco revela no hover ou no foco. */
  activeLabel?: string;
  /** Altura da pílula em px; a largura é 3,24 vezes a altura. */
  size?: number;
  /** Fixa o estado (0 repouso, 1 aberto), sem reagir a hover e foco. Útil para pôster ou captura. */
  progress?: number;
};

// Toda a geometria está em `em`: o botão define font-size = size / 195, então 1em = 1/195 da altura.
const U = 195;
const TRAVEL = 407; // quanto o botão azul corre, em em
const LABEL_SHIFT = 98; // quanto os textos deslizam, em em
const SPRING = { type: "spring", stiffness: 110, damping: 16, mass: 1 } as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// Curva do "fantasma" da seta (opacidade em função do progresso): sobe rápido, cai devagar.
const GHOST: [number, number][] = [
  [0, 0], [0.04, 0], [0.1, 0.1], [0.15, 0.205], [0.2, 0.3], [0.25, 0.405], [0.29, 0.45], [0.36, 0.408],
  [0.43, 0.374], [0.5, 0.348], [0.57, 0.322], [0.63, 0.284], [0.69, 0.234], [0.79, 0.154], [0.87, 0.095], [0.95, 0.031], [0.985, 0],
];

function ghost(p: number) {
  if (p <= 0 || p >= 0.985) return 0;
  for (let i = 1; i < GHOST.length; i++) {
    const [x1, y1] = GHOST[i];
    if (p <= x1) {
      const [x0, y0] = GHOST[i - 1];
      return y0 + ((y1 - y0) * (p - x0)) / (x1 - x0);
    }
  }
  return 0;
}

/** Tudo que muda com o progresso `p` (0 repouso, 1 aberto, com sobra da mola), como variáveis CSS. */
function varsFor(p: number): Record<string, string> {
  const dot = clamp(1 - (p - 0.2) / 0.4);
  const h = clamp((p - 0.1) / 0.5);
  return {
    "--gb-p": p.toFixed(4),
    "--gb-dot": dot.toFixed(4), // opacidade do ponto
    "--gb-dots": (1 - 0.25 * (1 - dot)).toFixed(4), // escala do ponto
    "--gb-arr": (0.3 + 0.7 * p).toFixed(4), // escala da seta
    "--gb-arro": clamp((p - 0.04) / 0.1).toFixed(4), // opacidade da seta
    "--gb-gh": ghost(p).toFixed(4), // opacidade do eco da seta
    "--gb-ghs": (0.336 + 0.784 * p).toFixed(4), // escala do eco da seta
    "--gb-ho": (0.4 * Math.min(clamp((p - 0.1) / 0.15), clamp((0.95 - p) / 0.35))).toFixed(4), // opacidade do pulso
    "--gb-hs": (1 + 0.6 * h).toFixed(4), // escala do pulso
    "--gb-hx": `${(-8 * h).toFixed(3)}px`, // deslocamento do pulso
    "--gb-ig": (0.25 + 0.75 * p).toFixed(4), // brilho interno do preenchimento
    "--gb-fo": clamp(p / 0.15).toFixed(4), // opacidade dos brilhos
  };
}

const layer: CSSProperties = { position: "absolute", pointerEvents: "none" };
const trackWidth = "max(112em, calc(112.2em + var(--gb-p) * 407em))";

const RIM =
  "linear-gradient(#fdfdfd 0%, #fbfbfb 1%, #f3f3f3 3%, #dcdcdc 8%, #bebebe 16%, #9a9a9a 26%, #717171 37%, #4a4a4a 50%, #6c6c6c 63%, #8f8f8f 74%, #b4b4b4 84%, #cecece 92%, #e3e3e3 97%, #e8e8e8 100%)";
const KNOB =
  "linear-gradient(#708dfb 0%, #6878fc 6.5%, #3a4ef4 25%, #081cf0 50%, #3c3cfc 75%, #5151f6 93.5%, #5351ec 100%)";
const ARROW = "M43.3 62.3H80.8M65.5 47L80.8 62.3L65.5 77.6";

export function GrooveButton({
  label = "Começar agora",
  activeLabel = "Bora crescer!",
  size = 96,
  progress,
  className,
  style,
  disabled,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onFocus,
  onBlur,
  ...rest
}: GrooveButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const p = useMotionValue(progress ?? 0);
  const reduced = useReducedMotion();
  const controlled = progress !== undefined;
  const state = useRef({ hover: false, focus: false, touch: false });
  const touchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [initialVars] = useState(() => varsFor(progress ?? 0));

  // Escreve as variáveis CSS direto no botão a cada passo da mola, sem re-render.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = (v: number) => {
      for (const [k, val] of Object.entries(varsFor(v))) el.style.setProperty(k, val);
    };
    write(p.get());
    return p.on("change", write);
  }, [p]);

  // Modo controlado: acompanha `progress` sem animar.
  useEffect(() => {
    if (progress !== undefined) p.set(progress);
  }, [progress, p]);

  useEffect(() => () => clearTimeout(touchTimer.current), []);

  const sync = () => {
    if (controlled || disabled) return;
    const s = state.current;
    const target = s.hover || s.focus || s.touch ? 1 : 0;
    if (reduced) p.set(target);
    else animate(p, target, SPRING);
  };

  // se o botão for desativado com o ponteiro em cima, fecha
  useEffect(() => {
    if (!disabled) return;
    state.current = { hover: false, focus: false, touch: false };
    p.set(0);
  }, [disabled, p]);

  const handleEnter = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerEnter?.(e);
    if (e.pointerType === "touch") return;
    state.current.hover = true;
    sync();
  };
  const handleLeave = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    state.current.hover = false;
    sync();
  };
  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (e.pointerType !== "touch") return;
    clearTimeout(touchTimer.current);
    state.current.touch = true;
    sync();
  };
  const endTouch = () => {
    if (!state.current.touch) return;
    clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => {
      state.current.touch = false;
      sync();
    }, 1400);
  };
  const handleUp = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerUp?.(e);
    endTouch();
  };
  const handleCancel = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerCancel?.(e);
    endTouch();
  };
  const handleFocus = (e: FocusEvent<HTMLButtonElement>) => {
    onFocus?.(e);
    // só abre com foco de teclado (:focus-visible), não com clique
    let visible = true;
    try {
      visible = e.currentTarget.matches(":focus-visible");
    } catch {
      /* navegador sem :focus-visible */
    }
    state.current.focus = visible;
    ringRef(e.currentTarget, visible);
    sync();
  };
  const handleBlur = (e: FocusEvent<HTMLButtonElement>) => {
    onBlur?.(e);
    state.current.focus = false;
    state.current.touch = false;
    ringRef(e.currentTarget, false);
    sync();
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      disabled={disabled}
      className={className}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
      onFocus={handleFocus}
      onBlur={handleBlur}
      {...rest}
      style={{
        position: "relative",
        display: "inline-block",
        verticalAlign: "middle",
        width: `${(632 / U) * size}px`,
        height: `${size}px`,
        fontSize: `${size / U}px`,
        fontFamily: "inherit",
        color: "inherit",
        padding: 0,
        border: 0,
        background: "none",
        borderRadius: "97.5em",
        outline: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        WebkitTapHighlightColor: "transparent",
        touchAction: "manipulation",
        ...initialVars,
        ...style,
      }}
    >
      {/* sombra projetada no chão */}
      <span
        aria-hidden
        style={{
          ...layer,
          top: "1em",
          left: 0,
          width: "632em",
          height: "194em",
          borderRadius: "97em",
          boxShadow:
            "0 2em 4em -6em rgb(0 0 0 / 0.39), 0 35em 42em -6em rgb(0 0 0 / 0.57), 0 99em 59em -8em rgb(0 0 0 / 0.29), 0 240em 178em -24em rgb(0 0 0 / 0.54)",
        }}
      />
      {/* luz que escorre debaixo do preenchimento */}
      <span
        aria-hidden
        style={{
          ...layer,
          top: "42em",
          left: "56em",
          height: "112em",
          width: trackWidth,
          borderRadius: "56em",
          mixBlendMode: "screen",
          opacity: "var(--gb-fo, 0)",
          boxShadow: "0 50em 62em rgb(140 135 220 / 0.37)",
        }}
      />
      {/* aro metálico */}
      <span
        aria-hidden
        style={{ ...layer, top: "1em", left: 0, width: "632em", height: "194em", borderRadius: "97em", background: RIM, boxShadow: "0 -1em rgb(0 0 0 / 0.88)" }}
      />
      {/* face */}
      <span
        aria-hidden
        style={{ ...layer, top: "6em", left: "6.2em", width: "619.6em", height: "184em", borderRadius: "90.8em / 92em", background: "linear-gradient(#b0b0b0, #787878)" }}
      />
      {/* trilho cavado: sombra em cima, luz embaixo */}
      <span
        aria-hidden
        style={{ ...layer, top: "37em", left: "53em", width: "526em", height: "119em", borderRadius: "59.5em", border: "2em solid rgb(0 0 0 / 0.1)" }}
      />
      <span
        aria-hidden
        style={{
          ...layer,
          top: "37em",
          left: "53em",
          width: "526em",
          height: "119em",
          borderRadius: "59.5em",
          border: "2em solid rgb(255 255 255 / 0.18)",
          transform: "translate(3em, 3em)",
        }}
      />
      {/* texto em repouso */}
      <Label tone="a">{label}</Label>
      {/* brilho azul em volta do preenchimento */}
      <span
        aria-hidden
        style={{
          ...layer,
          top: "42em",
          left: "56em",
          height: "112em",
          width: trackWidth,
          borderRadius: "56em",
          mixBlendMode: "screen",
          opacity: "var(--gb-fo, 0)",
          boxShadow: "0 0 48.5em rgb(0 0 255 / 0.86), 0 0 109.5em rgb(0 0 255 / 0.224), 0 24.4em 25em rgb(128 128 255 / 0.4)",
        }}
      />
      {/* preenchimento branco que acompanha o botão azul e revela o segundo texto */}
      <span
        aria-hidden
        style={{
          ...layer,
          top: "42em",
          left: "56em",
          height: "112em",
          width: trackWidth,
          borderRadius: "56em",
          overflow: "hidden",
          background: "#fcfcfd",
          boxShadow: "inset 0 0 20em rgb(120 165 255 / calc(0.72 * var(--gb-ig, 1)))",
        }}
      >
        <Label tone="b" offset>
          {activeLabel}
        </Label>
      </span>
      {/* halo que vaza do botão azul */}
      <span
        aria-hidden
        style={{
          ...layer,
          top: "35.8em",
          left: "50.2em",
          width: "124em",
          height: "124em",
          borderRadius: "50%",
          mixBlendMode: "screen",
          transform: `translateX(calc(var(--gb-p) * ${TRAVEL}em))`,
          boxShadow: "0 -1.5em 135em 40em rgb(0 0 255 / 0.78)",
        }}
      />
      {/* botão azul aceso */}
      <span
        aria-hidden
        style={{
          ...layer,
          top: "36.2em",
          left: "50.2em",
          width: "124em",
          height: "124em",
          borderRadius: "50%",
          background: KNOB,
          transform: `translateX(calc(var(--gb-p) * ${TRAVEL}em))`,
          boxShadow: "inset 0 1em rgb(80 200 245 / 0.75), 0 27.5em 45em -6em rgb(37 0 243 / 0.776), 0 115em 135em 10em rgb(37 0 243 / 0.3)",
        }}
      >
        <span
          style={{
            position: "absolute",
            inset: "6em 5.5em 5em",
            borderRadius: "50%",
            background: "linear-gradient(#1800f2, #3400ef)",
            boxShadow: "inset 0 2em 3em rgb(0 0 60 / 0.3)",
          }}
        />
        <svg viewBox="0 0 124 124" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
          <circle
            cx="61.5"
            cy="62.2"
            r="7.6"
            fill="#fff"
            style={{ transformOrigin: "62px 62.3px", opacity: "var(--gb-ho, 0)", transform: "translateX(var(--gb-hx, 0px)) scale(var(--gb-hs, 1))" }}
          />
          <path
            d={ARROW}
            fill="none"
            stroke="#fff"
            strokeWidth={15}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transformOrigin: "62px 62.3px", opacity: "var(--gb-gh, 0)", transform: "scale(var(--gb-ghs, 0.3))" }}
          />
          <path
            d={ARROW}
            fill="none"
            stroke="#fff"
            strokeWidth={5.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transformOrigin: "62px 62.3px", opacity: "var(--gb-arro, 0)", transform: "scale(var(--gb-arr, 0.3))" }}
          />
          <circle
            cx="61.5"
            cy="62.2"
            r="7.6"
            fill="#fff"
            style={{ transformOrigin: "62px 62.3px", opacity: "var(--gb-dot, 1)", transform: "scale(var(--gb-dots, 1))" }}
          />
        </svg>
      </span>
    </button>
  );
}

/** Anel de foco de teclado, aplicado por ref para não depender de CSS global. */
function ringRef(el: HTMLButtonElement, on: boolean) {
  el.style.outline = on ? "3em solid #2500f3" : "none";
  el.style.outlineOffset = on ? "8em" : "0";
}

function Label({ tone, offset, children }: { tone: "a" | "b"; offset?: boolean; children: string }) {
  return (
    <span
      aria-hidden
      style={{
        ...layer,
        top: offset ? "-42em" : 0,
        left: offset ? "-56em" : 0,
        width: "735em",
        height: `${U}em`,
        display: "grid",
        placeItems: "center",
        color: tone === "a" ? "#fff" : "#6886f6",
        transform: `translateX(calc(var(--gb-p) * -${LABEL_SHIFT}em))`,
      }}
    >
      <span
        style={{
          display: "block",
          whiteSpace: "nowrap",
          fontSize: "46em",
          fontWeight: 360,
          lineHeight: 1,
          textShadow: tone === "b" ? "0 0 3px rgb(104 134 246 / 0.45)" : undefined,
          transform: tone === "b" ? "translate(0.022em, 0.01em)" : "translateY(0.01em)",
        }}
      >
        {children}
      </span>
    </span>
  );
}
