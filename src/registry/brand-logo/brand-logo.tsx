"use client";

import type { CSSProperties, ReactNode } from "react";

/** Cor de cada camada: no modo mono tudo vira currentColor. */
type Paint = (layer: number) => string;
type Draw = (c: Paint) => ReactNode;

type Mark = { label: string; colors: string[]; draw: Draw };

const S = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Marcas fictícias, desenhadas só com formas geométricas. */
const MARKS = {
  reluz: {
    label: "Reluz",
    colors: ["#f2a93b"],
    draw: (c) => <circle cx="12" cy="12" r="9" fill={c(0)} />,
  },
  aurea: {
    label: "Áurea",
    colors: ["#e8743b"],
    draw: (c) => <path fill={c(0)} d="M12 2C12.8 8 16 11.2 22 12C16 12.8 12.8 16 12 22C11.2 16 8 12.8 2 12C8 11.2 11.2 8 12 2Z" />,
  },
  brisa: {
    label: "Brisa",
    colors: ["#2f9e8f", "#7cc9bd"],
    draw: (c) => (
      <>
        <rect x="2.5" y="8" width="3.5" height="8" rx="1.75" fill={c(1)} />
        <rect x="7.5" y="4" width="3.5" height="16" rx="1.75" fill={c(0)} />
        <rect x="12.5" y="2" width="3.5" height="20" rx="1.75" fill={c(0)} />
        <rect x="17.5" y="7" width="3.5" height="10" rx="1.75" fill={c(1)} />
      </>
    ),
  },
  nodo: {
    label: "Nodo",
    colors: ["#d6456b"],
    draw: (c) => (
      <>
        <path {...S} stroke={c(0)} strokeWidth="2" d="M7.5 11 16.5 7M7.5 13 16.5 17" />
        <circle cx="5" cy="12" r="3" fill={c(0)} />
        <circle cx="19" cy="6" r="3" fill={c(0)} />
        <circle cx="19" cy="18" r="3" fill={c(0)} />
      </>
    ),
  },
  vetor: {
    label: "Vetor",
    colors: ["#3b6cf0"],
    draw: (c) => <path {...S} stroke={c(0)} strokeWidth="2.6" d="M12 3.5 20.5 19.5H3.5Z" />,
  },
  pulso: {
    label: "Pulso",
    colors: ["#e0486a"],
    draw: (c) => <path {...S} stroke={c(0)} strokeWidth="2.4" d="M2 12H7L10 5L14 19L17 12H22" />,
  },
  quark: {
    label: "Quark",
    colors: ["#f0553a", "#7ac143", "#1da1f2", "#f7b500"],
    draw: (c) => (
      <>
        <rect x="3" y="3" width="8" height="8" rx="2" fill={c(0)} />
        <rect x="13" y="3" width="8" height="8" rx="2" fill={c(1)} />
        <rect x="3" y="13" width="8" height="8" rx="2" fill={c(2)} />
        <rect x="13" y="13" width="8" height="8" rx="2" fill={c(3)} />
      </>
    ),
  },
  orbe: {
    label: "Orbe",
    colors: ["#6a4ce0", "#b9a9f5"],
    draw: (c) => (
      <>
        <circle cx="12" cy="12" r="8.2" {...S} stroke={c(1)} strokeWidth="2.4" />
        <circle cx="12" cy="12" r="3.6" fill={c(0)} />
      </>
    ),
  },
  faisca: {
    label: "Faísca",
    colors: ["#f5b700"],
    draw: (c) => <path fill={c(0)} d="M13.5 2 5 13.5H11L10 22 19 10H13Z" />,
  },
  mosaico: {
    label: "Mosaico",
    colors: ["#4b5563", "#9ca3af"],
    draw: (c) => (
      <>
        {[5, 12, 19].flatMap((x, i) =>
          [5, 12, 19].map((y, j) => <circle key={`${i}${j}`} cx={x} cy={y} r="2" fill={c((i + j) % 2)} />),
        )}
      </>
    ),
  },
  prisma: {
    label: "Prisma",
    colors: ["#18a0a8"],
    draw: (c) => <path fill={c(0)} fillRule="evenodd" d="M12 2 22 20H2ZM12 9.5 16.5 17.5H7.5Z" />,
  },
  atlas: {
    label: "Atlas",
    colors: ["#2f7bd9"],
    draw: (c) => (
      <g {...S} stroke={c(0)} strokeWidth="1.9">
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12H21" />
      </g>
    ),
  },
  cinta: {
    label: "Cinta",
    colors: ["#2d6cdf", "#e8509b"],
    draw: (c) => (
      <g {...S} strokeWidth="2.3">
        <circle cx="8.6" cy="12" r="6" stroke={c(0)} />
        <circle cx="15.4" cy="12" r="6" stroke={c(1)} />
      </g>
    ),
  },
  dobra: {
    label: "Dobra",
    colors: ["#1f8a5b", "#6fd1a0"],
    draw: (c) => (
      <>
        <path fill={c(0)} d="M3 3H16L10 11H3Z" />
        <path fill={c(1)} d="M21 13H8L14 21H21Z" />
      </>
    ),
  },
  eixo: {
    label: "Eixo",
    colors: ["#e0553f"],
    draw: (c) => <path {...S} stroke={c(0)} strokeWidth="3.2" d="M12 3.5V20.5M3.5 12H20.5" />,
  },
  fluxo: {
    label: "Fluxo",
    colors: ["#3aa0e8"],
    draw: (c) => (
      <g {...S} stroke={c(0)} strokeWidth="2.3">
        <path d="M2.5 7Q7 3 12 7T21.5 7" />
        <path d="M2.5 12Q7 8 12 12T21.5 12" />
        <path d="M2.5 17Q7 13 12 17T21.5 17" />
      </g>
    ),
  },
  gomo: {
    label: "Gomo",
    colors: ["#f0803c", "#f5b27a"],
    draw: (c) => (
      <>
        <path fill={c(0)} d="M12 12V3A9 9 0 0 1 21 12Z" />
        <path fill={c(1)} d="M12 12V21A9 9 0 0 1 3 12Z" />
      </>
    ),
  },
  helice: {
    label: "Hélice",
    colors: ["#8a55e0", "#e0559e", "#f0a23c"],
    draw: (c) => (
      <>
        {[0, 60, 120].map((a, i) => (
          <rect key={a} x="10.4" y="2.5" width="3.2" height="19" rx="1.6" fill={c(i)} transform={`rotate(${a} 12 12)`} />
        ))}
      </>
    ),
  },
  iris: {
    label: "Íris",
    colors: ["#2b6fd6"],
    draw: (c) => (
      <>
        <circle cx="12" cy="12" r="8.4" {...S} stroke={c(0)} strokeWidth="2.2" />
        <circle cx="12" cy="12" r="3.8" fill={c(0)} />
      </>
    ),
  },
  junco: {
    label: "Junco",
    colors: ["#4aa35a", "#9bd3a2"],
    draw: (c) => (
      <>
        <rect x="3.5" y="9" width="4.4" height="12" rx="2.2" fill={c(1)} />
        <rect x="9.8" y="3" width="4.4" height="18" rx="2.2" fill={c(0)} />
        <rect x="16.1" y="12" width="4.4" height="9" rx="2.2" fill={c(1)} />
      </>
    ),
  },
  lamina: {
    label: "Lâmina",
    colors: ["#3f9d4a"],
    draw: (c) => <path fill={c(0)} d="M3.5 20.5C3.5 10 10 3.5 20.5 3.5C20.5 14 14 20.5 3.5 20.5Z" />,
  },
  mare: {
    label: "Maré",
    colors: ["#1f78c8", "#8cc4ee"],
    draw: (c) => (
      <>
        <circle cx="12" cy="6.8" r="3.2" fill={c(1)} />
        <path fill={c(0)} d="M2 13.5A10 10 0 0 0 22 13.5Z" />
      </>
    ),
  },
  nimbo: {
    label: "Nimbo",
    colors: ["#5b7fb8"],
    draw: (c) => (
      <g fill={c(0)}>
        <circle cx="8" cy="14" r="5" />
        <circle cx="14" cy="10.5" r="6" />
        <circle cx="19" cy="14.5" r="3.5" />
        <rect x="8" y="12" width="11" height="7" />
      </g>
    ),
  },
  onix: {
    label: "Ônix",
    colors: ["#7b8494"],
    draw: (c) => <path fill={c(0)} fillRule="evenodd" d="M12 2 21 7V17L12 22 3 17V7ZM12 7.2 16.6 9.8V14.2L12 16.8 7.4 14.2V9.8Z" />,
  },
  petala: {
    label: "Pétala",
    colors: ["#e0527a", "#f08ca8"],
    draw: (c) => (
      <>
        <circle cx="12" cy="6.6" r="4.4" fill={c(0)} />
        <circle cx="17.4" cy="12" r="4.4" fill={c(1)} />
        <circle cx="12" cy="17.4" r="4.4" fill={c(0)} />
        <circle cx="6.6" cy="12" r="4.4" fill={c(1)} />
      </>
    ),
  },
  quadra: {
    label: "Quadra",
    colors: ["#3b5bdb", "#f08c3c"],
    draw: (c) => (
      <>
        <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.5" {...S} stroke={c(0)} strokeWidth="2.4" />
        <rect x="8.4" y="8.4" width="7.2" height="7.2" rx="1.8" fill={c(1)} />
      </>
    ),
  },
  rumo: {
    label: "Rumo",
    colors: ["#e8573a"],
    draw: (c) => <path {...S} stroke={c(0)} strokeWidth="2.8" d="M4 12H20M13.5 5.5 20 12 13.5 18.5" />,
  },
  sulco: {
    label: "Sulco",
    colors: ["#a855d8", "#c78ae8", "#e2bef5"],
    draw: (c) => (
      <g {...S} strokeWidth="2.6">
        <path d="M4 15.5A4.5 4.5 0 0 1 8.5 20" stroke={c(0)} />
        <path d="M4 9.5A10.5 10.5 0 0 1 14.5 20" stroke={c(1)} />
        <path d="M4 3.5A16.5 16.5 0 0 1 20.5 20" stroke={c(2)} />
      </g>
    ),
  },
  trama: {
    label: "Trama",
    colors: ["#2aa198"],
    draw: (c) => <path {...S} stroke={c(0)} strokeWidth="2.8" d="M3.5 11 13 20.5M3.5 3.5 20.5 20.5M11 3.5 20.5 13" />,
  },
  umbra: {
    label: "Umbra",
    colors: ["#7a8396"],
    draw: (c) => (
      <>
        <circle cx="12" cy="12" r="8.6" {...S} stroke={c(0)} strokeWidth="2.2" />
        <path fill={c(0)} d="M12 3.4A8.6 8.6 0 0 0 12 20.6Z" />
      </>
    ),
  },
  vortice: {
    label: "Vórtice",
    colors: ["#6b4fe0"],
    draw: (c) => (
      <path {...S} stroke={c(0)} strokeWidth="2.2" d="M11 12a1.2 1.2 0 0 1 2.4 0a3.6 3.6 0 0 1-7.2 0a6 6 0 0 1 12 0a8.4 8.4 0 0 1-16.8 0" />
    ),
  },
  xisto: {
    label: "Xisto",
    colors: ["#e4572e", "#f08c6a"],
    draw: (c) => (
      <>
        <path fill={c(0)} d="M12 3 21 8 12 13 3 8Z" />
        <path {...S} stroke={c(1)} strokeWidth="2.2" d="M3 12.6 12 17.6 21 12.6M3 16.8 12 21.8 21 16.8" />
      </>
    ),
  },
  yara: {
    label: "Yara",
    colors: ["#1fa3d8"],
    draw: (c) => <path fill={c(0)} d="M12 2C12 2 5 10 5 15A7 7 0 0 0 19 15C19 10 12 2 12 2Z" />,
  },
  zenite: {
    label: "Zênite",
    colors: ["#2f6fe0", "#8fb4f5"],
    draw: (c) => (
      <>
        <path d="M12 2.8 21.2 12 12 21.2 2.8 12Z" {...S} stroke={c(1)} strokeWidth="2.2" />
        <circle cx="12" cy="12" r="3" fill={c(0)} />
      </>
    ),
  },
  arca: {
    label: "Arca",
    colors: ["#d98a2b"],
    draw: (c) => <path fill={c(0)} d="M4 21V12A8 8 0 0 1 20 12V21H15V12A3 3 0 0 0 9 12V21Z" />,
  },
  bruma: {
    label: "Bruma",
    colors: ["#64748b", "#a7b3c4"],
    draw: (c) => (
      <>
        <rect x="3" y="4" width="18" height="3.6" rx="1.8" fill={c(0)} />
        <rect x="6" y="10.2" width="15" height="3.6" rx="1.8" fill={c(1)} />
        <rect x="9" y="16.4" width="12" height="3.6" rx="1.8" fill={c(0)} />
      </>
    ),
  },
  cais: {
    label: "Cais",
    colors: ["#e0443e"],
    draw: (c) => <path fill={c(0)} d="M3 21V15H9V9H15V3H21V21Z" />,
  },
} satisfies Record<string, Mark>;

export type BrandName = keyof typeof MARKS;

/** Nomes das marcas fictícias incluídas, na ordem de exibição. */
export const BRAND_NAMES = Object.keys(MARKS) as BrandName[];

/** Nome legível de uma marca incluída. */
export function brandLabel(name: BrandName) {
  return MARKS[name].label;
}

export type BrandLogoProps = {
  /** Marca incluída. Ignorada quando `children` é passado. */
  name?: BrandName;
  /** mono herda a cor do texto; color usa as cores da marca. */
  variant?: "mono" | "color";
  /** Lado em px. */
  size?: number;
  /** Texto para leitor de tela. Vazio esconde o logo da leitura. */
  label?: string;
  /** Logo próprio (um <svg> ou qualquer nó), desenhado no mesmo tamanho. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

export function BrandLogo({ name = "reluz", variant = "mono", size = 20, label, children, className, style }: BrandLogoProps) {
  const mark = MARKS[name] as Mark | undefined;
  const text = label ?? (children ? undefined : mark?.label);
  const a11y = text ? ({ role: "img", "aria-label": text } as const) : ({ "aria-hidden": true } as const);

  if (children) {
    return (
      <span
        {...a11y}
        className={`inline-flex shrink-0 items-center justify-center ${className ?? ""}`}
        style={{ width: size, height: size, ...style }}
      >
        {children}
      </span>
    );
  }
  if (!mark) return null;

  const paint: Paint = (i) => (variant === "color" ? mark.colors[i % mark.colors.length] : "currentColor");
  return (
    <svg
      {...a11y}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`shrink-0 ${className ?? ""}`}
      style={style}
    >
      {mark.draw(paint)}
    </svg>
  );
}
