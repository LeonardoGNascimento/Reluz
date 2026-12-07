"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type RefObject,
  type ReactNode,
} from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";

export type MagnifyDockItem = {
  /** Glifo do ícone (um SVG, por exemplo). Ele não cresce junto com o quadrado, só o fundo. */
  icon: ReactNode;
  /** Nome do atalho: aparece na dica e vira o aria-label. */
  label: string;
  /** Se existir, o item é um link; senão é um botão. */
  href?: string;
  onClick?: () => void;
  /** Fundo do quadrado (qualquer valor CSS de `background`). Padrão: cinza-azulado. */
  background?: string;
  /** Mostra o ponto indicador embaixo (padrão do dock em `showIndicators`). */
  active?: boolean;
};

export type MagnifyDockProps = {
  /** Atalhos do dock. Sem a prop, mostra nove apps fictícios de exemplo. */
  items?: MagnifyDockItem[];
  /** Quanto o ícone sob o cursor cresce, em múltiplos do tamanho base (1.83 = 83% maior). */
  magnification?: number;
  /** Raio de influência do cursor, em px: além dele o ícone volta ao tamanho base. */
  distance?: number;
  /** Lado do ícone em repouso, em px. */
  size?: number;
  /** Mostra a dica com o nome ao passar o mouse ou focar. */
  showLabels?: boolean;
  /** Mostra o ponto embaixo de cada ícone. */
  showIndicators?: boolean;
  /** Texto de acessibilidade da barra. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

/* Glifos de exemplo: desenhados para a reluz, traço branco de 2px em grade 24. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-full w-full"
    >
      {children}
    </svg>
  );
}

export const DEFAULT_ITEMS: MagnifyDockItem[] = [
  {
    label: "Painel",
    background: "linear-gradient(to top right, #0e7490, #06b6d4 55%, #67e8f9)",
    icon: (
      <Glyph>
        <path d="M6 20v-6M12 20V6M18 20v-10" />
      </Glyph>
    ),
  },
  {
    label: "Rota",
    background: "linear-gradient(to top right, #4338ca, #6366f1 55%, #a5b4fc)",
    icon: (
      <Glyph>
        <circle cx="6" cy="18" r="2" />
        <circle cx="18" cy="6" r="2" />
        <path d="M8 18h5a3.5 3.5 0 0 0 0-7h-2a3.5 3.5 0 0 1 0-7h5" />
      </Glyph>
    ),
  },
  {
    label: "Horta",
    background: "linear-gradient(to top right, #15803d, #22c55e 55%, #bef264)",
    icon: (
      <Glyph>
        <path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z" />
        <path d="M5 19 14 10" />
      </Glyph>
    ),
  },
  {
    label: "Faísca",
    background: "linear-gradient(to top right, #d97706, #f59e0b 55%, #fde68a)",
    icon: (
      <Glyph>
        <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
      </Glyph>
    ),
  },
  {
    label: "Prisma",
    background: "linear-gradient(to top right, #be123c, #f43f5e 55%, #fda4af)",
    icon: (
      <Glyph>
        <path d="M12 3.5 20 9.5 12 20.5 4 9.5z" />
        <path d="M4 9.5h16M12 3.5 9 9.5l3 11 3-11z" />
      </Glyph>
    ),
  },
  {
    label: "Ondas",
    background: "linear-gradient(to top right, #1d4ed8, #3b82f6 55%, #93c5fd)",
    icon: (
      <Glyph>
        <path d="M3 8c3-3 6-3 9 0s6 3 9 0M3 13c3-3 6-3 9 0s6 3 9 0M3 18c3-3 6-3 9 0s6 3 9 0" />
      </Glyph>
    ),
  },
  {
    label: "Órbita",
    background: "linear-gradient(to top right, #7e22ce, #a855f7 55%, #d8b4fe)",
    icon: (
      <Glyph>
        <circle cx="12" cy="12" r="3" />
        <circle cx="12" cy="12" r="8.5" />
      </Glyph>
    ),
  },
  {
    label: "Cofre",
    background: "linear-gradient(to top right, #020617, #0f172a 60%, #1e293b)",
    icon: (
      <span className="block h-full w-full text-emerald-400">
        <Glyph>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <circle cx="12" cy="12" r="3" />
          <path d="M12 9V6M12 18v-3" />
        </Glyph>
      </span>
    ),
  },
  {
    label: "Ajustes",
    background: "linear-gradient(to top right, #475569, #64748b 55%, #a1a1aa)",
    icon: (
      <Glyph>
        <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </Glyph>
    ),
  },
];

const SPRING = { mass: 0.1, stiffness: 150, damping: 12 } as const;
const GLASS =
  "border border-white/50 bg-white/70 backdrop-blur-[40px] dark:border-white/10 dark:bg-slate-900/70";

type ItemProps = {
  item: MagnifyDockItem;
  mouseX: MotionValue<number>;
  radius: RefObject<number>;
  showLabel: boolean;
  showDot: boolean;
  animate: boolean;
};

function DockItem({ item, mouseX, radius, showLabel, showDot, animate }: ItemProps) {
  const box = useRef<HTMLLIElement>(null);
  // 0 = tamanho base, 1 = ampliação máxima. Linear no raio de influência.
  const reach = useTransform(mouseX, (x) => {
    const el = box.current;
    if (!el || !Number.isFinite(x)) return 0;
    const r = el.getBoundingClientRect();
    const d = Math.abs(x - r.x - r.width / 2);
    return Math.max(0, 1 - d / radius.current);
  });
  const k = useSpring(reach, SPRING);

  const side = "calc(var(--dock-size) + var(--k) * (var(--dock-peak) - var(--dock-size)))";
  const press = "transition-transform duration-150 active:scale-95";
  const shared = {
    "aria-label": item.label,
    className: `relative flex cursor-pointer items-center justify-center overflow-hidden border border-white/30 shadow-[0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1)] outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:border-white/10 ${press}`,
    style: {
      width: side,
      height: side,
      borderRadius: "calc(var(--dock-size) / 3)",
      background: item.background ?? "linear-gradient(to top right, #475569, #64748b 55%, #94a3b8)",
      color: "#fff",
      "--k": animate ? k : 0,
    } as unknown as CSSProperties,
    "data-dock-icon": "",
  } as const;
  const glyph = (
    <span
      className="block drop-shadow-sm"
      style={{ width: "calc(var(--dock-size) / 2)", height: "calc(var(--dock-size) / 2)" }}
    >
      {item.icon}
    </span>
  );

  return (
    <li ref={box} data-dock-item="" className="group/dock relative flex list-none flex-col items-center">
      {showLabel ? (
        <span
          aria-hidden
          data-dock-tip=""
          className="pointer-events-none absolute z-50 whitespace-nowrap rounded-md border border-white/10 bg-slate-900/90 px-3 py-1 text-[11px] font-medium tracking-wide text-white opacity-0 shadow-lg backdrop-blur-md transition-opacity duration-200 group-hover/dock:opacity-100 group-has-[:focus-visible]/dock:opacity-100 dark:bg-black/90"
          style={{ top: "calc(var(--dock-size) * -0.9167)" }}
        >
          {item.label}
        </span>
      ) : null}
      {item.href ? (
        <motion.a {...shared} href={item.href} onClick={item.onClick}>
          {glyph}
        </motion.a>
      ) : (
        <motion.button {...shared} type="button" onClick={item.onClick}>
          {glyph}
        </motion.button>
      )}
      {showDot ? (
        <span
          aria-hidden
          className="absolute -bottom-2 h-1.5 w-1.5 rounded-full bg-slate-700 shadow-sm dark:bg-white"
        />
      ) : null}
    </li>
  );
}

export function MagnifyDock({
  items = DEFAULT_ITEMS,
  magnification = 1.83,
  distance = 150,
  size = 48,
  showLabels = true,
  showIndicators = true,
  ariaLabel = "Dock",
  className,
  style,
}: MagnifyDockProps) {
  const reduced = !!useReducedMotion();
  const mouseX = useMotionValue(Infinity);
  const nav = useRef<HTMLElement>(null);
  const radius = useRef(distance);
  const [fit, setFit] = useState(1);

  useEffect(() => {
    radius.current = distance;
  }, [distance]);

  // Em telas estreitas o dock inteiro encolhe para caber no espaço do pai.
  const restWidth = (items.length * size + (items.length - 1) * (size * 14) / 48 + 26) | 0;
  useEffect(() => {
    const parent = nav.current?.parentElement;
    if (!parent) return;
    const measure = () => {
      const cs = getComputedStyle(parent);
      const room = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      setFit(room > 0 ? Math.min(1, room / restWidth) : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [restWidth]);

  const base = size * fit;
  const peak = base * magnification;
  const track = (e: PointerEvent) => {
    if (reduced || e.pointerType === "touch") return;
    mouseX.set(e.clientX);
  };
  const vars = {
    "--dock-size": `${base}px`,
    "--dock-peak": `${peak}px`,
    height: base + 32 * fit,
    gap: 14 * fit,
    padding: 12 * fit,
    borderRadius: 24 * fit,
    ...style,
  } as CSSProperties;

  return (
    <nav ref={nav} aria-label={ariaLabel} className="flex max-w-full justify-center overflow-visible">
      <ul
        data-magnify-dock=""
        onPointerMove={track}
        onPointerLeave={() => mouseX.set(Infinity)}
        onFocusCapture={(e) => {
          if (reduced || !e.target.matches(":focus-visible")) return;
          const r = (e.target.closest("li") as HTMLElement).getBoundingClientRect();
          mouseX.set(r.x + r.width / 2);
        }}
        onBlurCapture={() => mouseX.set(Infinity)}
        className={`m-0 flex select-none items-end overflow-visible ${GLASS} ${className ?? ""}`}
        style={vars}
      >
        {items.map((item, i) => (
          <DockItem
            key={`${item.label}-${i}`}
            item={item}
            mouseX={mouseX}
            radius={radius}
            showLabel={showLabels}
            showDot={item.active ?? showIndicators}
            animate={!reduced}
          />
        ))}
      </ul>
    </nav>
  );
}
