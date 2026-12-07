"use client";

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

export type ToolRingItem = {
  /** Nome da ferramenta. Vai para o texto alternativo da lista. */
  name: string;
  /** O desenho. Um <svg> com viewBox quadrado que usa `currentColor` ou as próprias cores. */
  icon: ReactNode;
  /** Com `bg`, o logo ganha um círculo dessa cor e o desenho fica de uma cor só (`fg`). Sem `bg`, o desenho fica solto. */
  bg?: string;
  /** Cor do desenho dentro do círculo. Padrão: branco. */
  fg?: string;
};

export type ToolRingProps = {
  /** Os logos. O padrão é uma lista de marcas fictícias. */
  items?: ToolRingItem[];
  /** O miolo do anel. Sem filhos, usa o título, o texto e o botão abaixo. */
  children?: ReactNode;
  /** "self": o bloco rola sozinho, cabe num card. "page": a página rola e o palco fica preso no topo. */
  mode?: "self" | "page";
  /** Quantas alturas de palco a rolagem leva do começo ao fim. */
  length?: number;
  /** Altura do palco no modo "self". Sem valor, vale a do className (ou a do pai) e, no mínimo, 320px. */
  height?: number | string;
  /** Segundos de uma volta sozinha (chegada e saída). 0 deixa a rolagem mandar. */
  autoplay?: number;
  /** Congela num quadro, de 0 a 1. 0,5 mostra o anel formado. */
  progress?: number;
  /** Tamanho base de cada logo, em px. */
  size?: number;
  /** Quanto o anel abre: 1 quase encosta nas bordas. */
  spread?: number;
  /** Desfoque máximo, em px, dos logos colados na câmera. */
  blur?: number;
  /** Texto pequeno que some quando a rolagem começa. Vazio esconde. */
  hint?: string;
  /** Quantos logos usar da lista. */
  count?: number;
  /** Título do miolo padrão. */
  title?: string;
  /** Texto de apoio do miolo padrão. */
  text?: string;
  /** Texto do botão do miolo padrão. Vazio esconde o botão. */
  cta?: string;
  /** Cor do botão do miolo padrão. */
  accent?: string;
  /** Destino do botão do miolo padrão. */
  href?: string;
  className?: string;
  style?: CSSProperties;
};

export type ToolRingHeadlineProps = {
  title?: string;
  text?: string;
  cta?: string;
  accent?: string;
  href?: string;
};

/* ---------------------------------------------------------------- marcas fictícias */

const S = (children: ReactNode, extra?: object) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...extra}>
    {children}
  </svg>
);

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Marcas inventadas (formas simples). A lista é só um exemplo: passe a sua em `items`. */
export const TOOL_RING_ITEMS: ToolRingItem[] = [
  { name: "Alba", bg: "#0b5cff", icon: S(<path fillRule="evenodd" d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 4a5 5 0 110 10 5 5 0 010-10z" />) },
  {
    name: "Brisa",
    icon: S(
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="#f2552c" strokeWidth="3" />
        <circle cx="12" cy="12" r="3.6" fill="#13a89a" />
      </>,
    ),
  },
  { name: "Cobre", bg: "#1b1b1f", icon: S(<path d="M12 3l8 6v12H4V9z" />) },
  { name: "Duna", bg: "#5560d6", icon: S(<path d="M12 2l10 10-10 10L2 12z" />) },
  {
    name: "Eixo",
    icon: S(
      <>
        <rect x="9.8" y="2" width="4.4" height="20" rx="2.2" transform="rotate(45 12 12)" fill="#e8453c" />
        <rect x="9.8" y="2" width="4.4" height="20" rx="2.2" transform="rotate(-45 12 12)" fill="#2d6cdf" fillOpacity="0.92" />
      </>,
    ),
  },
  { name: "Faro", bg: "#e0482b", icon: S(<path d="M12 2.5C8 8 5.5 11 5.5 14.5a6.5 6.5 0 0013 0C18.5 11 16 8 12 2.5z" />) },
  { name: "Gema", bg: "#7a3cf0", icon: S(<path d="M12 2l8.66 5v10L12 22l-8.66-5V7z" />) },
  {
    name: "Haste",
    bg: "#2f7bf6",
    icon: S(<path d="M4 9a2 2 0 014 0v10a2 2 0 01-4 0zm6-6a2 2 0 014 0v16a2 2 0 01-4 0zm6 9a2 2 0 014 0v7a2 2 0 01-4 0z" />),
  },
  { name: "Ilha", bg: "#0e9f8e", icon: S(<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z" />) },
  { name: "Juba", bg: "#f5c518", fg: "#1b1b1f", icon: S(<path d="M13 2L4 14h6l-1 8 9-12h-6z" />) },
  { name: "Kora", bg: "#1b1b1f", icon: S(<path d="M15 3.5A9 9 0 1015 20.5 7.5 7.5 0 0115 3.5z" />) },
  {
    name: "Lasca",
    icon: S(
      <>
        <path d="M3 11a9 9 0 0118 0z" fill="#7a4cff" />
        <path d="M5 13h14a7 7 0 01-14 0z" fill="#00a6e6" />
      </>,
    ),
  },
  { name: "Marfim", bg: "#c2410c", icon: S(<path d="M20 4C11 4 4 8 4 15v5h5c7 0 11-6 11-16z" />) },
  { name: "Nodo", bg: "#2f6df6", icon: S(<path d="M4 6l8 6-8 6V6zm8 0l8 6-8 6V6z" />) },
  {
    name: "Onda",
    icon: S(
      <>
        <path d="M3 9c3-4 6-4 9 0s6 4 9 0" {...stroke} stroke="#1597e5" />
        <path d="M3 16c3-4 6-4 9 0s6 4 9 0" {...stroke} stroke="#1fb89a" />
      </>,
    ),
  },
  { name: "Prisma", bg: "#d6336c", icon: S(<path d="M3 4l9 8-9 8zm18 0l-9 8 9 8z" />) },
  {
    name: "Quartzo",
    icon: S(
      <>
        <rect x="2.5" y="6" width="12" height="12" rx="3" fill="#8f6cf8" />
        <rect x="9.5" y="6" width="12" height="12" rx="3" fill="#2a4ec2" fillOpacity="0.88" />
      </>,
    ),
  },
  { name: "Rumo", bg: "#1b1b1f", icon: S(<path d="M7 4h13v13h-3V9.2L6.1 20.1 3.9 17.9 14.8 7H7z" />) },
  { name: "Seiva", bg: "#2f9e57", icon: S(<path d="M12 3a9 9 0 109 9h-9z" />) },
  {
    name: "Tijolo",
    icon: S(
      <>
        <circle cx="12" cy="12" r="9" fill="#ffb21f" />
        <path d="M12 3a9 9 0 010 18z" fill="#ef4a2b" />
      </>,
    ),
  },
  { name: "Umbra", bg: "#3d4350", icon: S(<path d="M6 3h12v18l-6-4.5L6 21z" />) },
  { name: "Vela", bg: "#12a5c9", icon: S(<path d="M6 3h12v4l-4 5 4 5v4H6v-4l4-5-4-5z" />) },
  {
    name: "Xisto",
    icon: S(
      <>
        <rect x="2" y="10" width="20" height="4" rx="2" transform="rotate(-45 12 12) translate(0 -6)" fill="#f2552c" />
        <rect x="2" y="10" width="20" height="4" rx="2" transform="rotate(-45 12 12)" fill="#f5b72e" />
        <rect x="2" y="10" width="20" height="4" rx="2" transform="rotate(-45 12 12) translate(0 6)" fill="#1fa971" />
      </>,
    ),
  },
  { name: "Yara", bg: "#e5484d", icon: S(<path d="M4 4h16v6H10v10H4z" />) },
  { name: "Zênite", bg: "#4b3fd8", icon: S(<path d="M3 21v-5h5v-5h5V6h5V3h3v18z" />) },
  {
    name: "Argila",
    icon: S(
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="#ff5a36" />
        <path d="M8 15.5V8.5l8 3.5z" fill="#fff" />
      </>,
    ),
  },
  { name: "Bússola", bg: "#0b5cff", icon: S(<path fillRule="evenodd" d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 110 8 4 4 0 010-8z" />) },
  { name: "Cinza", bg: "#8a8f98", icon: S(<path d="M3 15a9 9 0 0118 0zM3 18h18v3H3z" />) },
  {
    name: "Dobra",
    icon: S(
      <>
        <path d="M3 21v-8a9 9 0 0118 0v8z" fill="#7857f5" />
        <circle cx="12" cy="13" r="3.2" fill="#fff" />
      </>,
    ),
  },
  { name: "Esfera", bg: "#f08a24", fg: "#1b1b1f", icon: S(<path d="M12 21a9 9 0 100-18 9 9 0 000 18z" />) },
  { name: "Fenda", bg: "#1b1b1f", icon: S(<path d="M4 4h5v16H4zm11 0h5v10h-5z" />) },
  {
    name: "Grão",
    icon: S(
      <>
        <path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="#2f9e57" />
        <path d="M4 20c3-6 7-10 12-12" fill="none" stroke="#f5d76e" strokeWidth="1.8" strokeLinecap="round" />
      </>,
    ),
  },
  { name: "Hélice", bg: "#b3237f", icon: S(<path d="M5 4h14l-3.5 8L19 20H5l3.5-8z" />) },
  { name: "Íris", bg: "#0d8f6f", icon: S(<path d="M12 4a8 8 0 100 16 8 8 0 000-16zm0 4a4 4 0 110 8 4 4 0 010-8z" fillRule="evenodd" />) },
  {
    name: "Jade",
    icon: S(
      <>
        <path d="M3 21V10a7 7 0 0114 0v11z" fill="#10a37f" />
        <circle cx="17" cy="16" r="4.5" fill="#f5b72e" />
      </>,
    ),
  },
  { name: "Névoa", bg: "#6b7bd6", icon: S(<path d="M4 14a5 5 0 015-5 6 6 0 0111.5 2A3.5 3.5 0 0119 18H8a4 4 0 01-4-4z" />) },
  { name: "Orla", bg: "#e5484d", icon: S(<path fillRule="evenodd" d="M3 3h18v18H3zm4 4v10h10V7z" />) },
  {
    name: "Pólen",
    icon: S(
      <>
        <rect x="3" y="14" width="18" height="6" rx="3" fill="#ff6b3d" />
        <rect x="6" y="8.5" width="12" height="4.5" rx="2.25" fill="#f2b630" />
        <rect x="9" y="3" width="6" height="4.5" rx="2.25" fill="#1597e5" />
      </>,
    ),
  },
  { name: "Quilha", bg: "#10766a", icon: S(<path d="M3 5h18l-9 15z" />) },
  {
    name: "Ripa",
    icon: S(
      <>
        <rect x="3" y="4" width="18" height="4" rx="2" fill="#2f7bf6" />
        <rect x="3" y="10" width="13" height="4" rx="2" fill="#7a4cff" />
        <rect x="3" y="16" width="8" height="4" rx="2" fill="#ff5a36" />
      </>,
    ),
  },
  { name: "Sulco", bg: "#1b1b1f", icon: S(<path d="M3 8c3-3 6-3 9 0s6 3 9 0v4c-3 3-6 3-9 0s-6-3-9 0zm0 7c3-3 6-3 9 0s6 3 9 0v3c-3 3-6 3-9 0s-6-3-9 0z" />) },
  { name: "reluz", bg: "currentColor", icon: S(<circle cx="12" cy="12" r="8" />) },
];

/* ------------------------------------------------------------------- layout e curvas */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Slot = { x: number; y: number; scale: number; rot: number; delay: number; drift: number };

const WINDOW = 0.27;
const MAX_DELAY = 0.09;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

/** Lugares do anel: x e y em fração da meia-largura e da meia-altura do palco, escala e giro. Ordem angular. */
const RING: [number, number, number, number][] = [[0.039,-0.546,0.83,26],[0.098,-0.719,0.68,26],[0.3,-0.888,0.82,-4],[0.251,-0.531,0.79,-21],[0.395,-0.587,0.64,5],[0.542,-0.627,0.63,28],[0.404,-0.317,0.61,-21],[0.624,-0.354,0.72,33],[0.698,-0.267,0.85,29],[0.499,-0.093,0.7,-3],[0.592,-0.023,0.68,-23],[0.75,0.09,0.66,31],[0.468,0.112,0.66,-7],[0.617,0.324,0.79,24],[0.609,0.375,0.76,30],[0.475,0.471,0.82,24],[0.441,0.512,0.69,-6],[0.408,0.623,0.62,33],[0.201,0.531,0.76,-4],[0.23,0.745,0.68,-9],[0.106,0.85,0.65,9],[0.034,0.636,0.77,-7],[-0.073,0.749,0.7,-31],[-0.235,0.862,0.78,-25],[-0.196,0.558,0.95,-29],[-0.348,0.638,0.7,21],[-0.477,0.637,0.74,-24],[-0.465,0.471,0.74,16],[-0.506,0.416,0.84,-3],[-0.639,0.377,0.75,21],[-0.449,0.161,0.73,4],[-0.668,0.092,0.84,-1],[-0.727,0.027,0.79,-24],[-0.48,-0.082,0.81,17],[-0.611,-0.245,0.86,9],[-0.701,-0.35,0.63,-4],[-0.465,-0.41,0.69,4],[-0.436,-0.427,0.71,-29],[-0.496,-0.685,0.7,-26],[-0.227,-0.49,0.82,-6],[-0.268,-0.687,0.94,-4],[-0.17,-0.828,0.66,-30],[-0.06,-0.593,0.89,-22]];

/** Um lugar por logo. Com menos logos que lugares, pega lugares espaçados (o anel continua inteiro). Sorteios fixos: mesmo resultado no servidor e no cliente. */
function makeSlots(n: number): Slot[] {
  const rand = rng(7 + n * 131);
  const out: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const [x, y, scale, rot] = RING[Math.min(RING.length - 1, Math.floor(((i + 0.5) * RING.length) / n))];
    out.push({ x, y, scale, rot, delay: rand() * MAX_DELAY, drift: 0.09 + rand() * 0.13 });
  }
  return out;
}

/** Em palco estreito o título ocupa quase tudo: empurra o logo para fora do retângulo do miolo, se couber no palco. */
function clearHeadline(x: number, y: number, r: number, hw: number, hh: number, sw: number, sh: number): [number, number] {
  const padX = hw + r + 2;
  const padY = hh + r + 2;
  if (Math.abs(x) >= padX || Math.abs(y) >= padY) return [x, y];
  const dx = padX - Math.abs(x);
  const dy = padY - Math.abs(y);
  const sx = x < 0 ? -1 : 1;
  const sy = y < 0 ? -1 : 1;
  const nx = sx * padX;
  const ny = sy * padY;
  const fitX = Math.abs(nx) + r <= sw;
  const fitY = Math.abs(ny) + r <= sh;
  if (fitY && (dy <= dx || !fitX)) return [x, ny];
  if (fitX) return [nx, y];
  return [x, Math.max(-sh + r, Math.min(sh - r, ny))];
}

/** r: quanto falta para o logo chegar (1 = colado na câmera, 0 = no anel). */
const arrive = (p: number, d: number) => Math.pow(1 - clamp01((p - d) / WINDOW), 2.2);
/** e: quanto já saiu (0 = no anel, 1 = passou pela câmera). Espelho da chegada. */
const leave = (p: number, d: number) => Math.pow(1 - clamp01((1 - p - d) / WINDOW), 2);

/* ---------------------------------------------------------------------- componentes */

const DEFAULT_TITLE = "Todas as ferramentas, uma plataforma";
const DEFAULT_TEXT = "Conecte as ferramentas que você já usa e mantenha tudo em sincronia sem trabalho extra.";
const DEFAULT_CTA = "Integrar tudo";
const DEFAULT_ACCENT = "#581cf0";

export function ToolRingHeadline({
  title = DEFAULT_TITLE,
  text = DEFAULT_TEXT,
  cta = DEFAULT_CTA,
  accent = DEFAULT_ACCENT,
  href,
}: ToolRingHeadlineProps) {
  return (
    <div
      style={{
        display: "grid",
        justifyItems: "center",
        gap: "clamp(8px, 1.4cqw, 14px)",
        maxWidth: "62cqw",
        margin: "0 auto",
      }}
    >
      <h2
        style={{
          margin: 0,
          fontSize: "clamp(18px, 3.4cqw, 46px)",
          lineHeight: 1.08,
          fontWeight: 600,
          letterSpacing: "-0.045em",
          maxWidth: "11.5em",
          textWrap: "balance",
        }}
      >
        {title}
      </h2>
      {text ? (
        <p
          style={{
            margin: 0,
            maxWidth: "20em",
            fontSize: "clamp(10px, calc(0.45cqw + 8.5px), 15px)",
            lineHeight: 1.35,
            opacity: 0.62,
            textWrap: "balance",
          }}
        >
          {text}
        </p>
      ) : null}
      {cta ? (
        <a
          href={href}
          className="focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            marginTop: 4,
            display: "inline-flex",
            alignItems: "center",
            padding: "0.62em 1.15em",
            borderRadius: 999,
            background: accent,
            color: "#fff",
            fontSize: "clamp(10px, calc(0.2cqw + 9.4px), 14px)",
            fontWeight: 500,
            textDecoration: "none",
            cursor: "pointer",
            outlineColor: accent,
          }}
        >
          {cta}
        </a>
      ) : null}
    </div>
  );
}

export function ToolRing({
  items = TOOL_RING_ITEMS,
  children,
  mode = "self",
  length = 3,
  height,
  autoplay = 0,
  progress,
  size = 36,
  spread = 1,
  blur = 7,
  hint = "Role para baixo",
  count,
  title,
  text,
  cta,
  accent,
  href,
  className,
  style,
}: ToolRingProps) {
  const list = useMemo(() => (count === undefined ? items : items.slice(0, Math.max(0, Math.round(count)))), [items, count]);
  const slots = useMemo(() => makeSlots(list.length), [list.length]);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const logoRefs = useRef<(HTMLDivElement | null)[]>([]);
  const headRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  // tudo que o desenho precisa fica numa função que só mexe em estilo: nada de estado a cada rolagem
  const paint = useRef<(p: number) => void>(() => {});
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let w = stage.clientWidth;
    let h = stage.clientHeight;
    let last = 0;
    let scrollPx = 0;

    paint.current = (p: number) => {
      last = p;
      const hx = (w / 2) * spread;
      const hy = (h / 2) * spread;
      const k = (size / 36) * Math.min(1, Math.max(0.6, w / 640));
      const narrow = w < 520;
      const hw = (headRef.current?.offsetWidth ?? 0) / 2;
      const hh = (headRef.current?.offsetHeight ?? 0) / 2;
      for (let i = 0; i < slots.length; i++) {
        const el = logoRefs.current[i];
        if (!el) continue;
        const s = slots[i];
        const r = arrive(p, s.delay);
        const e = leave(p, s.delay);
        const near = Math.max(r, e);
        const f = (1 + s.drift * (p - 0.5)) / (1 - 0.75 * near);
        let bx = s.x * hx;
        let by = s.y * hy;
        if (narrow) [bx, by] = clearHeadline(bx, by, s.scale * k * size * 0.5, hw, hh, w / 2, h / 2);
        const x = bx * f;
        const y = by * f;
        const opacity = (1 - r * r * r) * (1 - Math.pow(e, 2.7));
        const rot = s.rot + 30 * r - 30 * e;
        const b = blur * Math.pow(near, 1.4);
        el.style.opacity = opacity < 0.002 ? "0" : String(opacity);
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${(s.scale * k * f).toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
        el.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : "";
      }
      const head = headRef.current;
      if (head) head.style.opacity = String(0.38 + 0.62 * smooth(p / 0.3) * smooth((1 - p) / 0.3));
      const hintEl = hintRef.current;
      if (hintEl) hintEl.style.opacity = String(clamp01(1 - scrollPx / 90));
    };

    const ro = new ResizeObserver(() => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      paint.current(last);
    });
    ro.observe(stage);
    if (headRef.current) ro.observe(headRef.current);

    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = rootRef.current;
    let raf = 0;
    let off: (() => void) | undefined;

    const fromScroll = () => {
      if (!root) return;
      if (mode === "page") {
        const rect = root.getBoundingClientRect();
        const span = rect.height - window.innerHeight;
        scrollPx = -rect.top;
        return span > 0 ? clamp01(-rect.top / span) : 0;
      }
      scrollPx = root.scrollTop;
      const span = root.scrollHeight - root.clientHeight;
      return span > 0 ? clamp01(root.scrollTop / span) : 0;
    };

    if (reduce || progress !== undefined || autoplay > 0) scrollPx = 1e3;
    if (reduce) {
      paint.current(0.5);
    } else if (progress !== undefined) {
      paint.current(clamp01(progress));
    } else if (autoplay > 0) {
      const t0 = performance.now();
      const tick = (now: number) => {
        paint.current((((now - t0) / 1000) % autoplay) / autoplay);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    } else if (root) {
      let queued = false;
      const onScroll = () => {
        if (queued) return;
        queued = true;
        raf = requestAnimationFrame(() => {
          queued = false;
          paint.current(fromScroll() ?? 0);
        });
      };
      const target: HTMLElement | Window = mode === "page" ? window : root;
      target.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      paint.current(fromScroll() ?? 0);
      off = () => {
        target.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      };
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      off?.();
    };
  }, [slots, size, spread, blur, mode, autoplay, progress]);

  const page = mode === "page";
  const frozen = progress !== undefined || autoplay > 0;
  const total = page ? `${(Math.max(1, length) + 1) * 100}svh` : `${(Math.max(1, length) + 1) * 100}%`;
  const stageHeight = `${100 / (Math.max(1, length) + 1)}%`;

  const stage = (
    <div
      ref={stageRef}
      style={{
        position: "sticky",
        top: 0,
        height: page ? "100svh" : stageHeight,
        overflow: "hidden",
        containerType: "inline-size",
        display: "grid",
        placeItems: "center",
      }}
    >
      <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>
        {list.map((item, i) => {
          const colored = item.bg !== undefined;
          const box = size * (colored ? 0.64 : 1);
          return (
            <div
              key={item.name}
              ref={(el) => {
                logoRefs.current[i] = el;
              }}
              style={{
                position: "absolute",
                left: -size / 2,
                top: -size / 2,
                width: size,
                height: size,
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                background: item.bg ?? "transparent",
                color: item.fg ?? (colored && item.bg !== "currentColor" ? "#fff" : "inherit"),
                willChange: "transform, opacity, filter",
                opacity: 0,
              }}
            >
              <span
                className="grid [&>svg]:size-full"
                style={{ width: box, height: box, filter: item.bg === "currentColor" ? "invert(1)" : undefined }}
              >
                {item.icon}
              </span>
            </div>
          );
        })}
      </div>

      <div ref={headRef} style={{ position: "relative", zIndex: 1, textAlign: "center", opacity: 0.38 }}>
        {children ?? <ToolRingHeadline title={title} text={text} cta={cta} accent={accent} href={href} />}
      </div>

      {hint ? (
        <div
          ref={hintRef}
          style={{
            position: "absolute",
            bottom: 22,
            left: 0,
            right: 0,
            textAlign: "center",
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: "0.01em",
            pointerEvents: "none",
          }}
        >
          {hint} ↓
        </div>
      ) : null}
    </div>
  );

  if (page) {
    return (
      <div ref={rootRef} className={className} style={{ position: "relative", height: total, ...style }}>
        {stage}
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: "relative",
        height,
        minHeight: 320,
        overflowY: frozen ? "hidden" : "auto",
        overscrollBehavior: "auto",
        scrollbarWidth: "none",
        width: "100%",
        ...style,
      }}
    >
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: total }}>{stage}</div>
    </div>
  );
}
