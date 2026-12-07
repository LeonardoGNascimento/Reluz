"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type GooeyTabsFile = {
  name: string;
  /** Texto à direita, ex.: "4 KB · hoje". */
  meta?: string;
};

export type GooeyTabsItem = {
  /** Identificador estável da aba. */
  id: string;
  label: string;
  files: GooeyTabsFile[];
};

export type GooeyTabsProps = {
  /** Abas e o conteúdo de cada uma. */
  tabs?: GooeyTabsItem[];
  /** Aba ativa (modo controlado). */
  value?: string;
  /** Aba inicial (modo não controlado). */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Cor da pasta. Padrão: cinza que acompanha o tema (usa `color-scheme`). */
  surface?: string;
  /** Intensidade da fusão entre a aba e a pasta, em px de desfoque. */
  blur?: number;
  /** Elasticidade da aba ao trocar (0 = firme, 1 = muito mole). */
  bounce?: number;
  /** Mostra tamanho e data de cada arquivo. */
  showMeta?: boolean;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_TABS: GooeyTabsItem[] = [
  {
    id: "2026",
    label: "2026",
    files: [
      { name: "aprender-a-meditar.md", meta: "4 KB · hoje" },
      { name: "horta-de-primavera.md", meta: "12 KB · ontem" },
      { name: "lista-de-viagens.md", meta: "2 KB · 3 out" },
      { name: "projetos-novos.md", meta: "9 KB · 28 set" },
    ],
  },
  {
    id: "2025",
    label: "2025",
    files: [
      { name: "receitas-de-familia.md", meta: "18 KB · 12 dez" },
      { name: "diario-de-leitura.md", meta: "7 KB · 2 nov" },
      { name: "reforma-da-cozinha.md", meta: "5 KB · 19 ago" },
    ],
  },
  {
    id: "2024",
    label: "2024",
    files: [
      { name: "trilhas-da-serra.md", meta: "3 KB · 30 nov" },
      { name: "planejamento-anual.md", meta: "11 KB · 8 jan" },
    ],
  },
  {
    id: "2023",
    label: "2023",
    files: [
      { name: "cartas-nunca-enviadas.md", meta: "6 KB · 24 dez" },
      { name: "curso-de-ceramica.md", meta: "8 KB · 14 jun" },
      { name: "contas-do-apartamento.md", meta: "2 KB · 3 mar" },
    ],
  },
];

const TAB_H = 44;
const ROW_H = 42;

function FileIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-55">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 16.5h6" />
    </svg>
  );
}

function FileList({ files, showMeta, animate, reduced }: { files: GooeyTabsFile[]; showMeta: boolean; animate: boolean; reduced: boolean }) {
  return (
    <ul className="m-0 list-none p-0">
      {files.map((f, i) => (
        <motion.li
          key={f.name}
          initial={animate && !reduced ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: reduced ? 0 : 0.05 + i * 0.05 }}
          className="flex items-center gap-3 px-1 py-2.5"
          style={{ borderBottom: "1px solid color-mix(in srgb, currentColor 12%, transparent)", minHeight: ROW_H }}
        >
          <FileIcon />
          <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{f.name}</span>
          {showMeta && f.meta ? (
            <span className="shrink-0 text-xs tabular-nums opacity-50">{f.meta}</span>
          ) : null}
        </motion.li>
      ))}
    </ul>
  );
}

export function GooeyTabs({
  tabs = DEFAULT_TABS,
  value,
  defaultValue,
  onValueChange,
  surface,
  blur = 12,
  bounce = 0.25,
  showMeta = true,
  className,
  style,
}: GooeyTabsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const reduced = !!useReducedMotion();
  const [inner, setInner] = useState(defaultValue ?? tabs[0]?.id ?? "");
  const current = value ?? inner;
  const found = tabs.findIndex((t) => t.id === current);
  const index = found < 0 ? 0 : found;
  const active = tabs[index];
  const btns = useRef<(HTMLButtonElement | null)[]>([]);

  if (!active) return null;

  const select = (i: number, focus = false) => {
    const t = tabs[i];
    if (!t) return;
    if (value === undefined) setInner(t.id);
    onValueChange?.(t.id);
    if (focus) btns.current[i]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const n = tabs.length;
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % n;
    else if (e.key === "ArrowLeft") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    select(next, true);
  };

  const fill = surface ?? "light-dark(#e3e2de, #2a2a2d)";
  const cell = 100 / tabs.length;
  const biggest = tabs.reduce((a, b) => (b.files.length > a.files.length ? b : a), tabs[0]);
  const damping = 30 - Math.min(Math.max(bounce, 0), 1) * 20;

  return (
    <div className={["relative w-full max-w-[560px] text-sm", className].filter(Boolean).join(" ")} style={style}>
      <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
          <filter id={`gooey-${uid}`}>
            <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -14" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* camada que funde: aba ativa + corpo da pasta */}
      <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col" style={{ filter: `url(#gooey-${uid})` }}>
        <div className="relative shrink-0" style={{ height: TAB_H }}>
          <motion.div
            className="absolute top-0 bottom-0 left-0"
            style={{ width: `${cell}%`, background: fill }}
            initial={false}
            animate={{ x: `${index * 100}%` }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping, mass: 0.9 }}
          />
        </div>
        <div className="flex-1" style={{ background: fill, borderRadius: "0 0 18px 18px" }} />
      </div>

      <div className="relative">
        <div role="tablist" aria-label="Anos" className="flex" style={{ height: TAB_H }}>
          {tabs.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                btns.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${t.id}`}
              aria-selected={i === index}
              aria-controls={`${uid}-panel`}
              tabIndex={i === index ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className="relative flex-1 cursor-pointer rounded-t-xl text-sm tabular-nums transition-opacity duration-200 outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-0"
              style={{ opacity: i === index ? 1 : 0.5, fontWeight: i === index ? 500 : 400 }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`${uid}-panel`}
          aria-labelledby={`${uid}-tab-${active.id}`}
          className="relative grid overflow-hidden px-7 py-5"
        >
          {/* dimensiona o painel pela maior lista, para a altura não pular entre abas */}
          <div aria-hidden className="invisible col-start-1 row-start-1">
            <FileList files={biggest.files} showMeta={showMeta} animate={false} reduced />
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={active.id}
              className="col-start-1 row-start-1"
              initial={reduced ? false : { opacity: 0, filter: "blur(4px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, filter: "blur(4px)", transition: { duration: 0.15 } }}
              transition={{ duration: 0.3 }}
            >
              <FileList files={active.files} showMeta={showMeta} animate reduced={reduced} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
