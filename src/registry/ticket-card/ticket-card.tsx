"use client";

import { useCallback, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react";

export type TicketCardProps = {
  /** Nome do evento. */
  event?: string;
  /** Data, já formatada. */
  date?: string;
  /** Horário, já formatado. */
  time?: string;
  /** Local do evento. */
  venue?: string;
  /** Lugar ou setor. */
  seat?: string;
  /** Código do ingresso. Gera o código de barras, sempre o mesmo para o mesmo texto. */
  code?: string;
  /** Cor de destaque (lugar, carimbo). */
  accent?: string;
  /** Superfície clara ou escura. */
  tone?: "light" | "dark";
  /** Chamado quando o canhoto é destacado. */
  onTear?: () => void;
  className?: string;
  style?: CSSProperties;
};

const TONES = {
  light: { bg: "#fbf9f4", fg: "#1d1c1a", muted: "#7b776d", line: "rgb(29 28 26 / 0.28)", shadow: "rgb(40 30 10 / 0.16)" },
  dark: { bg: "#27272b", fg: "#f1efe9", muted: "#9b9890", line: "rgb(241 239 233 / 0.28)", shadow: "rgb(0 0 0 / 0.5)" },
} as const;

const NOTCH = 11;
const TEAR_DISTANCE = 64;
const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", P052, Georgia, serif';

/** Máscara com recortes semicirculares nos cantos da borda `edge`. */
function notchMask(edge: "top" | "bottom"): CSSProperties {
  const y = edge === "top" ? "0%" : "100%";
  const img =
    `radial-gradient(circle at 0% ${y}, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) 0 0 / 51% 100% no-repeat, ` +
    `radial-gradient(circle at 100% ${y}, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) 100% 0 / 51% 100% no-repeat`;
  return { mask: img, WebkitMask: img };
}

/** Barras determinísticas: o mesmo código sempre desenha o mesmo desenho. */
function barsFor(code: string) {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 16777619) >>> 0;
  const out: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < 38; i++) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const w = 1 + ((h >>> 24) % 3);
    if (i % 2 === 0) out.push({ x, w });
    x += w;
  }
  return { bars: out, width: x };
}

function Barcode({ code, color }: { code: string; color: string }) {
  const { bars, width } = useMemo(() => barsFor(code), [code]);
  return (
    <svg aria-hidden viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" className="h-10 w-[120px] max-sm:h-8" fill={color}>
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={40} />
      ))}
    </svg>
  );
}

export function TicketCard({
  event = "Noite de Jazz no Pátio",
  date = "sáb, 14 jun",
  time = "20h30",
  venue = "Teatro do Pátio, São Paulo",
  seat = "B-14",
  code = "LM-48213-0614",
  accent = "#c8502d",
  tone = "light",
  onTear,
  className,
  style,
}: TicketCardProps) {
  const reduce = useReducedMotion();
  const t = TONES[tone];
  const statusId = useId();
  const [torn, setTorn] = useState(false);
  const dragged = useRef(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spin = useMotionValue(0);
  const opacity = useMotionValue(1);
  const rotate = useTransform([x, y, spin], ([vx, vy, vs]: number[]) =>
    reduce ? 0 : Math.max(-9, Math.min(9, vx * 0.1 + vy * 0.04)) + vs,
  );

  const tear = useCallback(
    (dir = 1) => {
      if (torn) return;
      setTorn(true);
      onTear?.();
      if (reduce) {
        animate(opacity, 0, { duration: 0.2 });
        return;
      }
      const spring = { type: "spring", stiffness: 70, damping: 11, mass: 1.1 } as const;
      animate(y, y.get() + 420, spring);
      animate(x, x.get() + dir * 70, spring);
      animate(spin, dir * 38, { type: "spring", stiffness: 40, damping: 9 });
      animate(opacity, 0, { duration: 0.5, delay: 0.25, ease: "easeIn" });
    },
    [torn, onTear, reduce, x, y, spin, opacity],
  );

  const onDragEnd = (_: unknown, info: PanInfo) => {
    setTimeout(() => {
      dragged.current = false;
    }, 0);
    if (info.offset.y > TEAR_DISTANCE || (info.velocity.y > 900 && info.offset.y > 28)) {
      tear(info.offset.x < 0 ? -1 : 1);
    }
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      tear();
    }
  };

  return (
    <div
      className={className}
      style={{ width: 280, maxWidth: "100%", color: t.fg, ...style }}
      data-torn={torn || undefined}
    >
      {/* corpo */}
      <div style={{ filter: `drop-shadow(0 6px 10px ${t.shadow})` }}>
        <div
          className="relative px-6 pt-6 pb-7 max-sm:px-5 max-sm:pt-3.5 max-sm:pb-4"
          style={{ background: t.bg, borderTopLeftRadius: 16, borderTopRightRadius: 16, ...notchMask("bottom") }}
        >
          <p className="text-[12px] max-sm:hidden" style={{ color: t.muted }}>
            Ingresso individual
          </p>
          <h3 className="mt-3 text-[26px] leading-[1.08] font-medium max-sm:mt-0 max-sm:text-[19px]" style={{ fontFamily: SERIF, textWrap: "balance" }}>
            {event}
          </h3>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px] max-sm:mt-3 max-sm:gap-y-1.5 max-sm:text-[12px]">
            <div>
              <dt style={{ color: t.muted }}>Data</dt>
              <dd className="mt-0.5 font-medium">{date}</dd>
            </div>
            <div>
              <dt style={{ color: t.muted }}>Horário</dt>
              <dd className="mt-0.5 font-medium">{time}</dd>
            </div>
            <div className="col-span-2">
              <dt style={{ color: t.muted }}>Local</dt>
              <dd className="mt-0.5 font-medium">{venue}</dd>
            </div>
          </dl>

          <div
            aria-hidden
            className="absolute right-[18px] bottom-0 left-[18px]"
            style={{ borderTop: `1.5px dashed ${t.line}` }}
          />

          {torn && (
            <motion.div
              id={statusId}
              role="status"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.6, rotate: -2 }}
              animate={{ opacity: 0.85, scale: 1, rotate: -9 }}
              transition={{ type: "spring", stiffness: 420, damping: 22, delay: reduce ? 0 : 0.35 }}
              className="absolute top-3 right-4 rounded-md px-2.5 py-1 text-[15px] font-semibold"
              style={{ color: accent, border: `2px solid ${accent}` }}
            >
              Usado
            </motion.div>
          )}
        </div>
      </div>

      {/* canhoto */}
      <motion.div
        role="button"
        tabIndex={torn ? -1 : 0}
        aria-disabled={torn}
        aria-label={torn ? "Canhoto destacado" : "Destacar canhoto. Arraste para baixo, ou pressione Enter."}
        drag={!torn}
        dragSnapToOrigin
        dragConstraints={{ top: 0, bottom: 160, left: -40, right: 40 }}
        dragElastic={0.18}
        dragTransition={{ bounceStiffness: 420, bounceDamping: 16 }}
        onDragStart={() => {
          dragged.current = true;
        }}
        onDragEnd={onDragEnd}
        onClick={() => !dragged.current && tear()}
        onKeyDown={onKey}
        whileDrag={{ cursor: "grabbing" }}
        style={{
          x,
          y,
          rotate,
          opacity,
          transformOrigin: "0% 0%",
          touchAction: "none",
          cursor: torn ? "default" : "grab",
          filter: `drop-shadow(0 6px 10px ${t.shadow})`,
          pointerEvents: torn ? "none" : undefined,
          outlineColor: accent,
        }}
        className="relative block rounded-b-2xl focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <div
          className="flex items-center justify-between gap-4 px-6 pt-5 pb-4 max-sm:px-5 max-sm:pt-3 max-sm:pb-2.5"
          style={{ background: t.bg, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, ...notchMask("top") }}
        >
          <div>
            <p className="text-[12px]" style={{ color: t.muted }}>
              Lugar
            </p>
            <p className="mt-0.5 text-[28px] leading-none font-semibold max-sm:text-[24px] tabular-nums" style={{ color: accent }}>
              {seat}
            </p>
            <p className="mt-3 text-[11px] whitespace-nowrap max-sm:hidden" style={{ color: t.muted }}>
              Puxe para destacar
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Barcode code={code} color={t.fg} />
            <p className="font-mono text-[10.5px] tracking-tight tabular-nums" style={{ color: t.muted }}>
              {code}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
