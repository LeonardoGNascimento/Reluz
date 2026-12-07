"use client";

import type { CSSProperties, ReactNode } from "react";

export type OrbitShape = "circulo" | "quadrado" | "triangulo" | "gota" | "hexagono" | "nuvem" | "pilula" | "mancha";

export type OrbitItem = {
  /** Foto (url). Quando existe, aparece recortada em círculo. */
  src?: string;
  /** Mascote desenhado em SVG, usado quando não há foto. */
  shape?: OrbitShape;
  /** Cor do mascote. */
  color?: string;
  /** Texto para leitores de tela. */
  label?: string;
};

export type OrbitRingsProps = {
  items?: OrbitItem[];
  /** Quantos itens em cada anel, de dentro para fora. */
  rings?: number[];
  /** Segundos da volta do anel de dentro. Os de fora são mais lentos e giram no sentido oposto. */
  duration?: number;
  /** O que fica no meio. */
  center?: ReactNode;
  pauseOnHover?: boolean;
  /** Largura da órbita em px (encolhe com o contêiner e com a tela). */
  size?: number;
  className?: string;
  style?: CSSProperties;
};

const SHAPES: OrbitShape[] = ["mancha", "circulo", "gota", "hexagono", "nuvem", "pilula", "quadrado", "triangulo"];
const COLORS = ["#f5b82e", "#f28a22", "#3b93f0", "#ef4b45", "#a0643a", "#8b5cf6", "#35c98a", "#e84fb0", "#27bfa5", "#d6b8f5"];

const DEFAULT_ITEMS: OrbitItem[] = [
  { shape: "mancha", color: "#f5b82e", label: "Mancha amarela" },
  { shape: "circulo", color: "#f28a22", label: "Círculo laranja" },
  { shape: "gota", color: "#3b93f0", label: "Gota azul" },
  { shape: "hexagono", color: "#ef4b45", label: "Hexágono vermelho" },
  { shape: "nuvem", color: "#a0643a", label: "Nuvem marrom" },
  { shape: "pilula", color: "#8b5cf6", label: "Pílula roxa" },
  { shape: "quadrado", color: "#3b93f0", label: "Quadrado azul" },
  { shape: "triangulo", color: "#ef4b45", label: "Triângulo vermelho" },
  { shape: "quadrado", color: "#d6b8f5", label: "Quadrado lilás" },
  { shape: "triangulo", color: "#35c98a", label: "Triângulo verde" },
  { shape: "circulo", color: "#e84fb0", label: "Círculo rosa" },
  { shape: "gota", color: "#27bfa5", label: "Gota verde-água" },
  { shape: "hexagono", color: "#35c98a", label: "Hexágono verde" },
  { shape: "nuvem", color: "#e84fb0", label: "Nuvem rosa" },
  { shape: "pilula", color: "#27bfa5", label: "Pílula verde-água" },
  { shape: "circulo", color: "#f28a22", label: "Círculo laranja" },
];

const PATHS: Record<OrbitShape, ReactNode> = {
  circulo: <circle cx="50" cy="50" r="44" />,
  quadrado: <rect x="10" y="10" width="80" height="80" rx="22" />,
  triangulo: <path d="M50 12 C54 12 57 14 60 19 L89 70 C94 79 89 88 79 88 L21 88 C11 88 6 79 11 70 L40 19 C43 14 46 12 50 12Z" />,
  gota: <path d="M50 6 C50 6 82 40 82 64 A32 32 0 0 1 18 64 C18 40 50 6 50 6Z" />,
  hexagono: <path d="M32 12 L68 12 C72 12 75 14 77 17 L94 46 C96 49 96 51 94 54 L77 83 C75 86 72 88 68 88 L32 88 C28 88 25 86 23 83 L6 54 C4 51 4 49 6 46 L23 17 C25 14 28 12 32 12Z" />,
  nuvem: (
    <path d="M30 80 C14 80 6 68 10 56 C6 44 14 32 28 33 C30 18 52 12 62 24 C76 16 94 28 90 46 C100 58 92 80 74 80Z" />
  ),
  pilula: <rect x="2" y="26" width="96" height="48" rx="24" />,
  mancha: <path d="M50 8 C72 6 94 22 92 48 C94 74 74 94 48 92 C22 94 6 72 8 48 C6 24 26 10 50 8Z" />,
};

/** Mascote simples: forma lisa e um brilho curvo no canto. */
function Token({ item, fallbackShape, fallbackColor }: { item: OrbitItem; fallbackShape: OrbitShape; fallbackColor: string }) {
  if (item.src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.src} alt="" draggable={false} className="block h-full w-full rounded-full object-cover" />
    );
  }
  const shape = item.shape ?? fallbackShape;
  const color = item.color ?? fallbackColor;
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full overflow-visible" aria-hidden="true">
      <g fill={color}>{PATHS[shape]}</g>
      <path d="M58 30 Q70 28 76 38" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

function Mark() {
  return (
    <span className="relative block h-full w-full rounded-full bg-current">
      <span className="absolute left-[56%] top-[26%] h-[14%] w-[26%] -rotate-[28deg] rounded-full bg-white mix-blend-difference" />
    </span>
  );
}

const CSS = `.reluz-orbit-spin{animation:reluz-orbit-spin linear infinite}
.reluz-orbit-hover:hover .reluz-orbit-spin{animation-play-state:paused}
@keyframes reluz-orbit-spin{to{rotate:360deg}}
@media (prefers-reduced-motion:reduce){.reluz-orbit-spin{animation:none}}`;

export function OrbitRings({
  items = DEFAULT_ITEMS,
  rings = [6, 10],
  duration = 38,
  center,
  pauseOnHover = true,
  size = 420,
  className,
  style,
}: OrbitRingsProps) {
  const list = items.length ? items : DEFAULT_ITEMS;
  const counts = rings.map((n) => Math.max(0, Math.round(n)));
  const n = counts.length;
  let cursor = 0;

  return (
    <div
      role="img"
      aria-label="Equipe em órbita"
      className={`reluz-orbit-root relative mx-auto aspect-square ${pauseOnHover ? "reluz-orbit-hover" : ""} ${className ?? ""}`}
      style={{ width: `min(${size}px, 100%, 50vw)`, ...style }}
    >
      {counts.map((count, r) => {
        const radius = n === 1 ? 32 : 22 + (20 * r) / (n - 1);
        const tile = Math.max(6, 11.1 - r * 2.6);
        const lap = duration * (1 + r * 0.55);
        const dir = r % 2 === 0 ? "normal" : "reverse";
        const back = r % 2 === 0 ? "reverse" : "normal";
        const base = r * 23;
        const ids = Array.from({ length: count }, () => cursor++);
        return (
          <div key={r} className="pointer-events-none absolute inset-0">
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-current opacity-[0.16]"
              style={{ width: `${radius * 2}%`, height: `${radius * 2}%` }}
            />
            <div className="reluz-orbit-spin absolute inset-0" style={{ animationDuration: `${lap}s`, animationDirection: dir }}>
              {ids.map((id, k) => {
                const a = ((base + (360 * k) / count) * Math.PI) / 180;
                const item = list[id % list.length];
                return (
                  <div
                    key={k}
                    className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${(50 + radius * Math.cos(a)).toFixed(3)}%`, top: `${(50 + radius * Math.sin(a)).toFixed(3)}%`, width: `${tile}%` }}
                  >
                    <div className="reluz-orbit-spin h-full w-full" style={{ animationDuration: `${lap}s`, animationDirection: back }}>
                      <Token item={item} fallbackShape={SHAPES[id % SHAPES.length]} fallbackColor={COLORS[id % COLORS.length]} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2" style={{ width: "18.3%" }}>
        {center ?? <Mark />}
      </div>
      <style>{CSS}</style>
    </div>
  );
}
