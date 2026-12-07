"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

export type SwipeToastCloseReason =
  | "timeout"
  | "swipe"
  | "action"
  | "close"
  | "escape"
  | "programmatic";

export type SwipeToastProps = {
  /** A primeira linha. */
  title?: ReactNode;
  /** A segunda linha, mais discreta. Vazio a oculta. */
  description?: ReactNode;
  /** Um ícone de 18px antes do texto. */
  icon?: ReactNode;
  /** O botão invertido. Vazio o oculta. */
  actionLabel?: ReactNode;
  /** Chamado quando a ação é pressionada, antes de fechar. */
  onAction?: () => void;
  /** Mude para false para fechar de fora. True de novo reabre. */
  open?: boolean;
  /** Chamado depois da saída (e do recolhimento, se inline). */
  onClose?: (reason: SwipeToastCloseReason) => void;
  /** Superfície do card e texto da ação. */
  background?: string;
  /** Tinta: título, descrição a 66% e preenchimento da ação. */
  color?: string;
  /** A linha em chamas. */
  fuseColor?: string;
  /** Largura do card em px, limitada ao pai quando inline. */
  width?: number;
  /** Raio dos cantos em px. */
  radius?: number;
  /** Quanto tempo a subida e a queda levam, em ms. */
  slideMs?: number;
  /** Ultrapassagem do retorno após um arraste abandonado. 0 para seco. */
  settleBounce?: number;
  /** Quanto um arraste lento precisa descer para a soltura dispensar. */
  swipeDistance?: number;
  /** Milissegundos até se fechar sozinho. 0 mantém até ser dispensado. */
  duration?: number;
  /** Em qual borda a linha queima. "none" mantém o timer, sem mostrar. */
  fuse?: "bottom" | "top" | "none";
  /** O hover congela a linha e o timer. */
  pauseOnHover?: boolean;
  /** Adiciona uma cruz no fim da linha. */
  closeButton?: boolean;
  /** No fluxo do pai, em vez de fixo no canto inferior direito da viewport. */
  inline?: boolean;
  /** Desligado remove o arraste e o Escape. */
  dismissible?: boolean;
  className?: string;
  style?: CSSProperties;
};

type Phase = "open" | "closing" | "gone";

const EASE_CSS = "cubic-bezier(0.23,1,0.32,1)";
// arrasto para cima: elástico que satura perto de RUBBER_MAX px
const RUBBER_MAX = 15;
const RUBBER_K = 27;
// velocidade (px/ms) acima da qual um toque rápido sempre dispensa
const FLICK_VELOCITY = 0.5;
const CARD_LINE = "color-mix(in srgb, var(--st-ink) 66%, transparent)";

/* Ícone "check" em negrito do Phosphor Icons (https://phosphoricons.com, licença MIT). */
export function SwipeToastCheckIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      fill="currentColor"
      viewBox="0 0 256 256"
    >
      <path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z" />
    </svg>
  );
}

export function SwipeToast({
  title = "Arquivo arquivado",
  description = "",
  icon,
  actionLabel = "",
  onAction,
  open = true,
  onClose,
  background = "#27272a",
  color = "#f5f5f5",
  fuseColor = "#f4f1ea",
  width = 356,
  radius = 12,
  slideMs = 400,
  settleBounce = 0.2,
  swipeDistance = 40,
  duration = 4000,
  fuse = "bottom",
  pauseOnHover = true,
  closeButton = false,
  inline = false,
  dismissible = true,
  className,
  style,
}: SwipeToastProps) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(open ? "open" : "gone");
  const [mounted, setMounted] = useState(false);
  const [swiping, setSwiping] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [dragExit, setDragExit] = useState(false);

  const phaseRef = useRef<Phase>(phase);
  const cardRef = useRef<HTMLDivElement>(null);
  const fuseRef = useRef<HTMLElement>(null);
  const hoverRef = useRef(false);
  const leavingRef = useRef(false);
  const swipingRef = useRef(false);
  const timers = useRef<number[]>([]);
  const onCloseRef = useRef(onClose);
  const onActionRef = useRef(onAction);
  useEffect(() => {
    onCloseRef.current = onClose;
    onActionRef.current = onAction;
  });

  // arrasto (px) e progresso da saída por arrasto (0..1)
  const dragY = useMotionValue(0);
  const prog = useMotionValue(0);
  const heightRef = useRef(71);
  const y = useTransform([dragY, prog], ([d, p]: number[]) => d + p * heightRef.current);
  const fade = useMotionValue(1);

  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  /** Termina a saída: marca "gone" e avisa depois do recolhimento inline. */
  const finish = useCallback(
    (reason: SwipeToastCloseReason) => {
      setPhaseBoth("gone");
      later(() => onCloseRef.current?.(reason), inline ? 220 : 0);
    },
    [inline, later, setPhaseBoth],
  );

  const dismiss = useCallback(
    (reason: SwipeToastCloseReason) => {
      if (phaseRef.current !== "open" || leavingRef.current) return;
      leavingRef.current = true;
      setPhaseBoth("closing");
      later(() => finish(reason), reduce ? 200 : slideMs * 0.7 + 50);
    },
    [finish, later, reduce, setPhaseBoth, slideMs],
  );

  // entrada: duas rAF para o navegador pintar o estado inicial e animar até o aberto
  useEffect(() => {
    let a = 0;
    let b = 0;
    a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setMounted(true));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [cycle]);

  // `open` de fora: false fecha, true reabre
  const firstOpen = useRef(true);
  useEffect(() => {
    if (firstOpen.current) {
      firstOpen.current = false;
      return;
    }
    let id = 0;
    if (!open) {
      id = requestAnimationFrame(() => dismiss("programmatic"));
    } else if (phaseRef.current !== "open") {
      id = requestAnimationFrame(() => {
        timers.current.forEach(clearTimeout);
        timers.current = [];
        dragY.set(0);
        prog.set(0);
        fade.set(1);
        leavingRef.current = false;
        setDragExit(false);
        setMounted(false);
        setPhaseBoth("open");
        setCycle((c) => c + 1);
      });
    }
    return () => cancelAnimationFrame(id);
  }, [open, dismiss, dragY, prog, fade, setPhaseBoth]);

  useEffect(() => {
    const list = timers;
    return () => list.current.forEach(clearTimeout);
  }, []);

  // pavio: relógio próprio que congela com hover/arrasto e rearma ao mudar a duração
  useEffect(() => {
    if (phase !== "open" || !mounted) return;
    const el = fuseRef.current;
    let elapsed = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      if (leavingRef.current) return;
      if (!hoverRef.current && !swipingRef.current) elapsed += dt;
      const left = duration > 0 ? Math.max(0, 1 - elapsed / duration) : 1;
      if (el) el.style.transform = `scaleX(${left})`;
      if (duration > 0 && elapsed >= duration) {
        dismiss("timeout");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, mounted, duration, cycle, dismiss]);

  // Escape fecha enquanto o card está com foco ou sob o ponteiro
  useEffect(() => {
    if (!dismissible || phase !== "open") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const card = cardRef.current;
      if (hoverRef.current || (card && card.contains(document.activeElement))) {
        dismiss("escape");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dismissible, phase, dismiss]);

  /* ---------- gesto ---------- */
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    base: number | null;
    samples: { t: number; y: number }[];
  } | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dismissible || phaseRef.current !== "open" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, base: null, samples: [] };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.base === null) {
      const dy = e.clientY - d.y;
      const dx = e.clientX - d.x;
      if (Math.abs(dy) < 1 || Math.abs(dy) < Math.abs(dx)) return;
      d.base = e.clientY;
      swipingRef.current = true;
      setSwiping(true);
      dragY.stop();
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const raw = e.clientY - d.base;
    dragY.set(raw >= 0 ? raw : -RUBBER_MAX * (1 - Math.exp(raw / RUBBER_K)));
    const now = performance.now();
    d.samples.push({ t: now, y: e.clientY });
    while (d.samples.length > 2 && now - d.samples[0].t > 100) d.samples.shift();
  };

  const release = (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.base === null) return;
    swipingRef.current = false;
    setSwiping(false);
    const now = performance.now();
    const first = d.samples[0];
    const v = first && now - first.t > 0 ? (e.clientY - first.y) / Math.max(16, now - first.t) : 0;
    const ty = dragY.get();
    const out = !cancelled && (ty >= swipeDistance || v > FLICK_VELOCITY);
    if (out) {
      heightRef.current = cardRef.current?.offsetHeight ?? 71;
      leavingRef.current = true;
      setDragExit(true);
      // a saída por arrasto não usa a transição do slot: o card segue o dedo e cai
      if (reduce) {
        animate(prog, 1, { duration: 0.15 });
        animate(fade, 0, { duration: 0.15 });
        later(() => finish("swipe"), 150);
      } else {
        // queda: mola criticamente amortecida; a opacidade some bem mais rápido que a posição
        animate(prog, 1, { type: "spring", stiffness: 1024, damping: 64, mass: 1 });
        animate(fade, 0, { duration: 0.22, ease: (x) => (1 - Math.exp(-7.5 * x)) / (1 - Math.exp(-7.5)) });
        later(() => finish("swipe"), 225);
      }
    } else if (reduce) {
      animate(dragY, 0, { duration: 0.12 });
    } else {
      const zeta = Math.min(1, Math.max(0.3, 1 - settleBounce));
      animate(dragY, 0, {
        type: "spring",
        stiffness: 380,
        damping: 2 * zeta * Math.sqrt(380),
        mass: 1,
      });
    }
  };

  const closing = phase !== "open" || !mounted;
  const showAction = actionLabel !== "" && actionLabel != null;
  const showDesc = description !== "" && description != null;
  const slide = `${slideMs}ms`;
  const slotTransition = reduce
    ? "opacity 200ms ease"
    : phase === "open"
      ? `transform ${slide} ${EASE_CSS}, opacity ${slideMs * 0.6}ms ease`
      : `transform ${slideMs * 0.7}ms ${EASE_CSS}, opacity ${slideMs * 0.5}ms ease`;

  return (
    <div
      data-phase={phase}
      data-inline={inline}
      data-fuse={fuse}
      data-dismissible={dismissible}
      data-mounted={mounted}
      className={`grid text-[13px] leading-normal [color:var(--st-ink)] ${
        inline
          ? "w-[min(var(--st-w),100%)]"
          : "fixed right-8 bottom-[calc(32px+env(safe-area-inset-bottom,0px))] z-[999999999] w-[min(var(--st-w),calc(100vw-64px))] max-[600px]:right-4 max-[600px]:bottom-[calc(16px+env(safe-area-inset-bottom,0px))] max-[600px]:w-[min(var(--st-w),calc(100vw-32px))]"
      } ${className ?? ""}`}
      style={
        {
          "--st-bg": background,
          "--st-ink": color,
          "--st-fuse": fuseColor,
          "--st-w": `${width}px`,
          "--st-radius": `${radius}px`,
          "--st-slide": slide,
          "--st-gap": "10px",
          gridTemplateRows: inline ? (closing ? "0fr" : "1fr") : "1fr",
          transition: inline
            ? `grid-template-rows ${
                phase === "gone" ? "200ms" : phase === "closing" ? `${slideMs * 0.7}ms` : slide
              } ${EASE_CSS}`
            : undefined,
          ...style,
        } as CSSProperties
      }
    >
      <div className="min-h-0">
        <div
          style={{
            marginTop: inline ? "var(--st-gap)" : undefined,
            visibility: phase === "gone" ? "hidden" : undefined,
            opacity: closing ? 0 : 1,
            transform: reduce ? "none" : closing && !dragExit ? "translateY(100%)" : "translateY(0)",
            transition: dragExit ? "none" : slotTransition,
          }}
        >
          <motion.div
            ref={cardRef}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            tabIndex={0}
            data-swiping={swiping ? "" : undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => release(e, false)}
            onPointerCancel={(e) => release(e, true)}
            onPointerEnter={() => {
              if (pauseOnHover) hoverRef.current = true;
            }}
            onPointerLeave={() => {
              hoverRef.current = false;
            }}
            className={`relative flex items-center gap-2 overflow-hidden p-4 outline-none select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--st-ink)_55%,transparent)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${
              dismissible ? "cursor-grab touch-none data-[swiping]:cursor-grabbing" : "cursor-default"
            }`}
            style={{
              y,
              opacity: fade,
              background: "var(--st-bg)",
              borderRadius: "var(--st-radius)",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05), 0 4px 12px rgba(0,0,0,0.1)",
            }}
          >
            {icon != null ? (
              <span
                aria-hidden="true"
                className="inline-flex h-[18px] w-[18px] flex-none [&_svg]:h-full [&_svg]:w-full"
              >
                {icon}
              </span>
            ) : null}
            <span className="flex min-w-0 flex-auto flex-col gap-px">
              <span className="leading-normal font-medium">{title}</span>
              {showDesc ? (
                <span className="leading-[1.4] font-normal" style={{ color: CARD_LINE }}>
                  {description}
                </span>
              ) : null}
            </span>
            {showAction ? (
              <button
                type="button"
                onClick={() => {
                  onActionRef.current?.();
                  dismiss("action");
                }}
                className="h-6 flex-none cursor-pointer touch-manipulation rounded-[5px] border-0 px-2 text-xs font-medium outline-none [-webkit-tap-highlight-color:transparent] [background:var(--st-ink)] [color:var(--st-bg)] [font-family:inherit] [transition:transform_160ms_cubic-bezier(0.23,1,0.32,1),opacity_160ms_ease] focus-visible:ring-2 focus-visible:ring-[var(--st-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--st-bg)] active:[transform:scale(0.97)] motion-reduce:active:[transform:none] [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-[0.88]"
              >
                {actionLabel}
              </button>
            ) : null}
            {closeButton ? (
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => dismiss("close")}
                className="grid h-6 w-6 flex-none cursor-pointer place-items-center rounded-[5px] border-0 bg-transparent p-0 outline-none [color:var(--st-ink)] opacity-60 [transition:opacity_160ms_ease] focus-visible:ring-2 focus-visible:ring-[var(--st-ink)] [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
              >
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            ) : null}
            <i
              ref={fuseRef}
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-0.5 origin-left"
              style={{
                top: fuse === "top" ? 0 : undefined,
                bottom: fuse === "top" ? "auto" : 0,
                opacity: fuse === "none" ? 0 : 1,
                background:
                  "linear-gradient(90deg,transparent 0%,color-mix(in srgb,var(--st-fuse) 18%,transparent) 9%,color-mix(in srgb,var(--st-fuse) 50%,transparent) 18%,color-mix(in srgb,var(--st-fuse) 84%,transparent) 28%,var(--st-fuse) 38%,var(--st-fuse) 62%,color-mix(in srgb,var(--st-fuse) 84%,transparent) 72%,color-mix(in srgb,var(--st-fuse) 50%,transparent) 82%,color-mix(in srgb,var(--st-fuse) 18%,transparent) 91%,transparent 100%)",
              }}
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
