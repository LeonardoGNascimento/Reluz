"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

export type LogoWallItem = {
  /** Nome da marca: rótulo no hover e texto para leitor de tela. */
  name: string;
  /** O logo. Um <svg> com fill="currentColor" herda a cor do texto. */
  icon: ReactNode;
  /** Cor que o logo ganha no hover (aplicada como color). Sem ela, usa a cor do texto. */
  color?: string;
};

export type LogoWallProps = {
  /** Os logos. Com mais logos que células, as ondas vão trocando os que estão à vista. */
  logos?: LogoWallItem[];
  /** Colunas da grade. */
  columns?: number;
  /** Linhas da grade. */
  rows?: number;
  /** Intervalo entre as ondas, em ms. */
  every?: number;
  /** Quantas células giram em cada onda. */
  perWave?: number;
  /** Largura máxima da grade em px; abaixo disso ela acompanha o contêiner. */
  maxWidth?: number;
  /** Lado do logo em px. */
  iconSize?: number;
  className?: string;
  style?: CSSProperties;
};

const CELL_HEIGHT = 96;
const STAGGER_MS = 130;
const SPRING = { type: "spring", stiffness: 170, damping: 18 } as const;
const LINE = "1px dashed color-mix(in srgb, currentColor 10%, transparent 90%)";

function Mark({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" className="shrink-0">
      {children}
    </svg>
  );
}

/** Marcas fictícias, só formas geométricas simples. */
const DEFAULT_LOGOS: { name: string; color: string; draw: ReactNode }[] = [
  { name: "Reluz", color: "#18181a", draw: <circle cx="12" cy="12" r="10" /> },
  { name: "Prisma", color: "#e2572b", draw: <path d="M12 2.5 22 20H2Z" /> },
  { name: "Colmeia", color: "#d99a1c", draw: <path d="M12 1.5 21 6.75v10.5L12 22.5 3 17.25V6.75ZM12 7.5l-4 2.3v4.4l4 2.3 4-2.3V9.8Z" fillRule="evenodd" /> },
  { name: "Faísca", color: "#7a5af8", draw: <path d="M12 1c.9 6.2 4.8 10.1 11 11-6.2.9-10.1 4.8-11 11-.9-6.2-4.8-10.1-11-11C7.2 11.1 11.1 7.2 12 1Z" /> },
  { name: "Marola", color: "#1f8fbf", draw: <path d="M2 8c3.3-4 6.7-4 10 0s6.7 4 10 0M2 14c3.3-4 6.7-4 10 0s6.7 4 10 0M2 20c3.3-4 6.7-4 10 0s6.7 4 10 0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /> },
  { name: "Folha", color: "#2f9e5b", draw: <path d="M12 1.5c6 4.5 6 16.5 0 21-6-4.5-6-16.5 0-21Z" /> },
  { name: "Grade", color: "#2f6fed", draw: <><rect x="2" y="2" width="9" height="9" rx="2.5" /><rect x="13" y="2" width="9" height="9" rx="2.5" /><rect x="2" y="13" width="9" height="9" rx="2.5" /><rect x="13" y="13" width="9" height="9" rx="2.5" /></> },
  { name: "Anel", color: "#e0447a", draw: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" fillRule="evenodd" /> },
  { name: "Lua", color: "#5b6bd6", draw: <path d="M20 14.5A9 9 0 1 1 9.5 4a7.2 7.2 0 0 0 10.5 10.5Z" /> },
  { name: "Pilha", color: "#14958f", draw: <><rect x="2" y="3" width="20" height="5" rx="2.5" /><rect x="2" y="9.5" width="20" height="5" rx="2.5" /><rect x="2" y="16" width="20" height="5" rx="2.5" /></> },
  { name: "Arco", color: "#cf4a2e", draw: <path d="M2 21V12a10 10 0 0 1 20 0v9h-6v-9a4 4 0 0 0-8 0v9Z" /> },
  { name: "Nó", color: "#8a4fd1", draw: <><path d="M6 17 12 6l6 11Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="12" cy="5" r="3.2" /><circle cx="5" cy="18" r="3.2" /><circle cx="19" cy="18" r="3.2" /></> },
  { name: "Eixo", color: "#c2381f", draw: <path d="M12 1 23 12 12 23 1 12ZM12 7l-5 5 5 5 5-5Z" fillRule="evenodd" /> },
  { name: "Quadrante", color: "#e08a1c", draw: <path d="M12 2a10 10 0 1 0 10 10H12Z" /> },
  { name: "Trama", color: "#2b7de0", draw: <path d="M3 3h18v4H7v4h14v4H7v6H3Z" /> },
  { name: "Pico", color: "#3a9d5d", draw: <path d="M1 20 8.5 6l4 7 3-4L23 20Z" /> },
  { name: "Ciclo", color: "#d6439a", draw: <path d="M12 3a9 9 0 1 0 9 9" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /> },
  { name: "Duna", color: "#c98a2b", draw: <path d="M1 18c4-9 8-9 11-3 3-4 6-4 11 3v3H1Z" /> },
];

function defaultLogos(size: number): LogoWallItem[] {
  return DEFAULT_LOGOS.map((l) => ({ name: l.name, color: l.color, icon: <Mark size={size}>{l.draw}</Mark> }));
}

function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

type Layer = { item: LogoWallItem; p: ReturnType<typeof useMotionValue<number>>; role: "in" | "out"; reduced: boolean };

/** Uma face da célula: gira em torno de um eixo atrás do plano (-24px), como uma aba de painel. */
function Face({ item, p, role, reduced, hovered }: Layer & { hovered: boolean }) {
  const rotateX = useTransform(p, (v) => (reduced ? 0 : role === "in" ? -90 * (1 - v) : 90 * v));
  const y = useTransform(p, (v) => (reduced ? 0 : role === "in" ? 14 * (1 - v) : -14 * v));
  const opacity = useTransform(p, (v) => {
    const c = Math.min(1, Math.max(0, v));
    return role === "in" ? c : 1 - c;
  });
  return (
    <motion.div
      aria-hidden={role === "out" ? true : undefined}
      className="absolute inset-0 grid place-items-center"
      style={{ rotateX, y, opacity, originX: 0.5, originY: 0.5, originZ: -24, willChange: "transform, opacity" }}
    >
      <motion.span
        role="img"
        aria-label={item.name}
        className="grid"
        animate={{ y: hovered ? -6 : 0, scale: hovered ? 1.12 : 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 22 }}
        style={{
          color: hovered ? item.color : undefined,
          filter: hovered ? "none" : "grayscale(1)",
          opacity: hovered ? 1 : 0.62,
          transition: "filter 0.3s, opacity 0.3s",
        }}
      >
        {item.icon}
      </motion.span>
    </motion.div>
  );
}

function Cell({ item, col, row, lastCol }: { item: LogoWallItem; col: number; row: number; lastCol: boolean }) {
  const reduced = useReducedMotion() ?? false;
  const [cur, setCur] = useState(item);
  const [prev, setPrev] = useState<LogoWallItem | null>(null);
  const [hovered, setHovered] = useState(false);
  const p = useMotionValue(1);

  if (item !== cur) {
    setPrev(cur);
    setCur(item);
  }

  useLayoutEffect(() => {
    if (!prev) return;
    p.jump(0);
    const controls = animate(p, 1, reduced ? { duration: 0.3, ease: "easeOut" } : SPRING);
    let live = true;
    controls.then(() => {
      if (live) setPrev(null);
    });
    return () => {
      live = false;
      controls.stop();
    };
  }, [prev, p, reduced]);

  return (
    <li
      className="relative list-none"
      style={{
        height: CELL_HEIGHT,
        perspective: 600,
        borderRight: lastCol ? undefined : LINE,
        borderTop: row > 0 ? LINE : undefined,
      }}
      data-col={col}
      tabIndex={0}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {prev ? <Face key={prev.name + "-out"} item={prev} p={p} role="out" reduced={reduced} hovered={hovered} /> : null}
      <Face key={cur.name} item={cur} p={p} role="in" reduced={reduced} hovered={hovered} />
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 text-center"
        style={{ bottom: 12, fontSize: 11.5, fontWeight: 600 }}
        initial={false}
        animate={{ opacity: hovered ? 0.7 : 0, y: hovered ? 0 : 4 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        {cur.name}
      </motion.span>
    </li>
  );
}

function Wall({ logos, columns, rows, every, perWave, maxWidth, className, style }: Required<Pick<LogoWallProps, "logos" | "columns" | "rows" | "every" | "perWave" | "maxWidth">> & Pick<LogoWallProps, "className" | "style">) {
  const total = columns * rows;
  const n = logos.length;
  const rootRef = useRef<HTMLUListElement>(null);
  const [slots, setSlots] = useState<number[]>(() => Array.from({ length: total }, (_, i) => i % n));
  const slotsRef = useRef(slots);
  const visible = useRef(true);

  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (n <= 1) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const run = () => {
      if (!visible.current || document.hidden) return;
      const taken = new Set(slotsRef.current);
      const pool = shuffle(Array.from({ length: n }, (_, i) => i).filter((i) => !taken.has(i)));
      const cells = shuffle(Array.from({ length: total }, (_, i) => i)).slice(0, Math.min(perWave, total, pool.length));
      cells.forEach((cell, k) => {
        const brand = pool[k];
        const t = setTimeout(() => {
          timers.delete(t);
          setSlots((s) => {
            if (s.includes(brand)) return s;
            const next = [...s];
            next[cell] = brand;
            return next;
          });
        }, k * STAGGER_MS);
        timers.add(t);
      });
    };
    const id = setInterval(run, Math.max(400, every));
    return () => {
      clearInterval(id);
      timers.forEach(clearTimeout);
    };
  }, [n, total, every, perWave]);

  return (
    <ul
      ref={rootRef}
      aria-label="Logos"
      className={`m-0 grid w-full p-0 ${className ?? ""}`}
      style={{
        maxWidth,
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        maskImage: "linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)",
        WebkitMaskImage: "linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)",
        ...style,
      }}
    >
      {Array.from({ length: total }, (_, i) => (
        <Cell
          key={i}
          item={logos[slots[i] ?? i % n]}
          col={i % columns}
          row={Math.floor(i / columns)}
          lastCol={i % columns === columns - 1}
        />
      ))}
    </ul>
  );
}

/** Faixa de logos em grade: ondas viram células em 3D para outros logos, sem repetir os que estão à vista. */
export function LogoWall({
  logos,
  columns = 5,
  rows = 2,
  every = 2200,
  perWave = 3,
  maxWidth = 600,
  iconSize = 30,
  className,
  style,
}: LogoWallProps) {
  const list = useMemo(() => (logos && logos.length > 0 ? logos : defaultLogos(iconSize)), [logos, iconSize]);
  const cols = Math.max(1, Math.round(columns));
  const rws = Math.max(1, Math.round(rows));
  return (
    <Wall
      key={`${cols}x${rws}x${list.length}`}
      logos={list}
      columns={cols}
      rows={rws}
      every={every}
      maxWidth={maxWidth}
      perWave={Math.max(1, Math.round(perWave))}
      className={className}
      style={style}
    />
  );
}
