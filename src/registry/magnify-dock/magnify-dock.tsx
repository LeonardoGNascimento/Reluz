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
  /** Glifo do ícone (um SVG com currentColor, por exemplo). Ele não cresce junto com o botão, só o fundo. */
  icon: ReactNode;
  /** Nome do atalho: aparece na dica e vira o aria-label. */
  label: string;
  /** Se existir, o item é um link; senão é um botão. */
  href?: string;
  onClick?: () => void;
  /** Item atual: ícone e ponto em destaque (âmbar no site). */
  active?: boolean;
};

export type MagnifyDockProps = {
  /** Atalhos do dock. Sem a prop, mostra oito atalhos genéricos de exemplo. */
  items?: MagnifyDockItem[];
  /** Quanto o ícone sob o cursor cresce, em múltiplos do tamanho base (1.83 = 83% maior). */
  magnification?: number;
  /** Raio de influência do cursor, em px: além dele o ícone volta ao tamanho base. */
  distance?: number;
  /** Lado do ícone em repouso, em px. */
  size?: number;
  /** Mostra a dica com o nome ao passar o mouse ou focar. */
  showLabels?: boolean;
  /** Mostra o ponto embaixo do item ativo. */
  showIndicators?: boolean;
  /** Texto de acessibilidade da barra. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

/* Glifos de exemplo: desenhados para a reluz, traço de 1.5 em grade 24, currentColor. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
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
    label: "Início",
    active: true,
    icon: (
      <Glyph>
        <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-5.5h-6V20H5a1 1 0 0 1-1-1z" />
      </Glyph>
    ),
  },
  {
    label: "Busca",
    icon: (
      <Glyph>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </Glyph>
    ),
  },
  {
    label: "Biblioteca",
    icon: (
      <Glyph>
        <path d="M5 4v16M10 4v16" />
        <path d="m14.5 5.5 4.2-1 2.3 14.3-4.2 1z" />
      </Glyph>
    ),
  },
  {
    label: "Projetos",
    icon: (
      <Glyph>
        <path d="M3.5 7.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" />
      </Glyph>
    ),
  },
  {
    label: "Mensagens",
    icon: (
      <Glyph>
        <path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4.5 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
        <path d="M8.5 9.5h7M8.5 12.5h4" />
      </Glyph>
    ),
  },
  {
    label: "Calendário",
    icon: (
      <Glyph>
        <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
        <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
      </Glyph>
    ),
  },
  {
    label: "Arquivos",
    icon: (
      <Glyph>
        <path d="M7 3.5h6.5L18.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z" />
        <path d="M13.5 3.5v5h5" />
      </Glyph>
    ),
  },
  {
    label: "Ajustes",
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
const ACCENT = "var(--dock-accent, var(--reluz-accent, currentColor))";
const FG = "var(--reluz-fg, currentColor)";
const BG = "var(--reluz-bg, canvas)";
const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;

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
    // distância em tela convertida para layout (o raio é em px de layout; o rect encolhe sob transform)
    const k = el.offsetWidth ? r.width / el.offsetWidth : 1;
    const d = Math.abs(x - r.x - r.width / 2) / k;
    return Math.max(0, 1 - d / radius.current);
  });
  const k = useSpring(reach, SPRING);

  const side = "calc(var(--dock-size) + var(--k) * (var(--dock-peak) - var(--dock-size)))";
  const on = !!item.active;
  const shared = {
    "aria-label": item.label,
    "aria-current": on ? "page" : undefined,
    className:
      "relative flex cursor-pointer items-center justify-center border outline-none transition-[color,background-color,border-color,transform] duration-150 hover:!text-[var(--dk-fg)] active:scale-95 focus-visible:ring-2 focus-visible:ring-[var(--dk-accent)]",
    style: {
      width: side,
      height: side,
      borderRadius: `calc(${side} / 3.2)`,
      color: on ? ACCENT : mix(FG, 68),
      background: `linear-gradient(${on ? mix(ACCENT, 12) : mix(FG, 5)}, ${on ? mix(ACCENT, 12) : mix(FG, 5)}), ${BG}`,
      borderColor: on ? mix(ACCENT, 28) : mix(FG, 8),
      "--dk-fg": FG,
      "--dk-accent": ACCENT,
      "--k": animate ? k : 0,
    } as unknown as CSSProperties,
    "data-dock-icon": "",
  } as const;
  const glyph = (
    <span className="block" style={{ width: `calc(${side} / 2)`, height: `calc(${side} / 2)` }}>
      {item.icon}
    </span>
  );

  return (
    <li ref={box} data-dock-item="" className="group/dock relative flex list-none flex-col items-center">
      {showLabel ? (
        <span
          aria-hidden
          data-dock-tip=""
          className="pointer-events-none absolute z-50 whitespace-nowrap rounded-full px-2.5 py-1 font-sans text-[11px] font-medium leading-none opacity-0 transition-opacity duration-200 group-hover/dock:opacity-100 group-has-[:focus-visible]/dock:opacity-100"
          style={{
            top: "calc(var(--dock-size) * -0.9167)",
            background: FG,
            color: BG,
            boxShadow: "var(--reluz-shadow, none)",
          }}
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
          className="absolute -bottom-[9px] h-1 w-1 rounded-full"
          style={{ background: ACCENT }}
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
  const restWidth = (items.length * size + (items.length - 1) * (size * 10) / 48 + 20) | 0;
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
    height: base + 24 * fit,
    gap: 10 * fit,
    padding: `${10 * fit}px ${10 * fit}px ${14 * fit}px`,
    borderRadius: 20 * fit,
    background: mix(BG, 72),
    borderColor: mix(FG, 9),
    color: FG,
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
        className={`m-0 flex select-none items-end overflow-visible border backdrop-blur-xl ${className ?? ""}`}
        style={vars}
      >
        {items.map((item, i) => (
          <DockItem
            key={`${item.label}-${i}`}
            item={item}
            mouseX={mouseX}
            radius={radius}
            showLabel={showLabels}
            showDot={showIndicators && !!item.active}
            animate={!reduced}
          />
        ))}
      </ul>
    </nav>
  );
}
