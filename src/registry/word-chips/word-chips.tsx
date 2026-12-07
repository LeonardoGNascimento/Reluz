"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export type WordChipSlot = { word: string; icon: ReactNode };
export type WordChipPart = {
  /** Texto antes do chip. */
  before: string;
  /** Palavras que o chip alterna, cada uma com seu ícone. */
  slot: WordChipSlot[];
};

export type WordChipsProps = {
  /** Texto do selo de cima. */
  title?: string;
  /** Trechos da frase: o texto antes e as palavras que cada chip alterna. */
  parts?: WordChipPart[];
  /** Fim da frase. */
  after?: string;
  /** Intervalo da troca automática, em ms. 0 desliga; o clique sempre troca. */
  interval?: number;
  className?: string;
  style?: CSSProperties;
};

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

const ICONS = {
  chat: (
    <Svg>
      <path d="M2.5 5.5A2.5 2.5 0 0 1 5 3h8.5A2.5 2.5 0 0 1 16 5.5v4A2.5 2.5 0 0 1 13.5 12H8.2l-3.3 2.6V12A2.5 2.5 0 0 1 2.5 9.5z" fill="#ffc531" />
      <path d="M5.2 6.4h7.2M5.2 8.9h4.2" stroke="#b07a00" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M9 11.8A2.5 2.5 0 0 1 11.5 9.3h8A2.5 2.5 0 0 1 22 11.8V16a2.5 2.5 0 0 1-2.5 2.5h-.6v2.8l-3.4-2.8h-4A2.5 2.5 0 0 1 9 16z" fill="#2f86ff" />
      <circle cx="13.7" cy="13.9" r="1.1" fill="#fff" />
      <circle cx="17.4" cy="13.9" r="1.1" fill="#fff" />
    </Svg>
  ),
  theme: (
    <Svg>
      <path d="M1.5 9h4M2.5 12h3M1.5 15h4" stroke="#2f86ff" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
      <g transform="rotate(-9 14.5 12)">
        <rect x="7" y="3.5" width="15" height="17" rx="4" fill="#1b2130" />
        <circle cx="14.6" cy="10" r="3.1" fill="#3d8bff" />
        <rect x="11" y="15" width="3.6" height="2.4" rx="1.2" fill="#fff" />
        <rect x="15.6" y="14.3" width="3.6" height="2.4" rx="1.2" fill="#9cc2ff" />
      </g>
    </Svg>
  ),
  toggle: (
    <Svg>
      <rect x="1.5" y="6" width="21" height="12" rx="6" fill="#26d466" />
      <circle cx="16.4" cy="12" r="4.4" fill="#fff" />
      <circle cx="16.4" cy="12" r="2.6" fill="none" stroke="#26d466" strokeWidth="1.4" />
    </Svg>
  ),
  motion: (
    <Svg>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#efe9ff" />
      <path d="M5.5 18.5C7 9 11 6 18.5 5.5" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" />
      <path d="M5.5 18.5 8 11.5M18.5 5.5 12 6.4" stroke="#c4b5fd" strokeWidth="1.1" />
      <circle cx="8" cy="11.5" r="1.4" fill="#8b5cf6" />
      <circle cx="12" cy="6.4" r="1.4" fill="#8b5cf6" />
    </Svg>
  ),
  swatches: (
    <Svg>
      <rect x="9.5" y="2.5" width="7" height="17" rx="2.5" transform="rotate(32 13 11)" fill="#3b82f6" />
      <rect x="8.5" y="3" width="7" height="17" rx="2.5" transform="rotate(14 12 11.5)" fill="#a855f7" />
      <rect x="6" y="3.5" width="7" height="17" rx="2.5" transform="rotate(-6 9.5 12)" fill="#ff4d6d" />
      <rect x="3.5" y="4" width="7" height="17" rx="2.5" transform="rotate(-22 7 12.5)" fill="#ffb020" />
      <circle cx="6.6" cy="17.4" r="1.4" fill="#fff" />
    </Svg>
  ),
  type: (
    <Svg>
      <text x="12" y="17.2" textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#1fc95b">
        Aa
      </text>
    </Svg>
  ),
  ruler: (
    <Svg>
      <rect x="1" y="8" width="22" height="8" rx="2" transform="rotate(-38 12 12)" fill="#ffd23f" />
      <path d="M7.4 14.3l1.3 1.7M10 12.2l1.9 2.4M12.6 10.1l1.3 1.7M15.2 8l1.9 2.4" stroke="#a37b00" strokeWidth="1.1" strokeLinecap="round" />
    </Svg>
  ),
  icons: (
    <Svg>
      <path d="M8.6 19.5S2 15.4 2 10.4A4 4 0 0 1 8.6 7.6a4 4 0 0 1 6.6 2.8c0 5-6.6 9.1-6.6 9.1z" fill="#ff3d7f" />
      <path d="M17.6 3 13.4 12h3.4l-1.6 8.6 5.6-10.4h-3.6l2.4-7.2z" fill="#38bdf8" stroke="#fff" strokeWidth=".8" strokeLinejoin="round" />
    </Svg>
  ),
  badge: (
    <Svg>
      <path d="M12 1.8l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3.1-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3.1 3.2.1z" fill="#8b5cf6" />
      <path d="m8.2 12.2 2.6 2.6 5-5.3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  ),
  glow: (
    <Svg>
      <defs>
        <filter id="lc-wc-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>
      <circle cx="10" cy="13" r="7" fill="#ff8a3d" filter="url(#lc-wc-soft)" />
      <circle cx="14" cy="10" r="5.5" fill="#ff4fa3" filter="url(#lc-wc-soft)" opacity=".85" />
      <path d="M18.5 2.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" fill="#ffc531" />
    </Svg>
  ),
  burst: (
    <Svg>
      <g stroke="#d97757" strokeLinecap="round" strokeWidth="2.1">
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6 + 0.1;
          const r = i % 2 ? 7.2 : 9.6;
          return (
            <line key={i} x1={(12 + Math.cos(a) * 2.2).toFixed(2)} y1={(12 + Math.sin(a) * 2.2).toFixed(2)} x2={(12 + Math.cos(a) * r).toFixed(2)} y2={(12 + Math.sin(a) * r).toFixed(2)} />
          );
        })}
      </g>
    </Svg>
  ),
  cube: (
    <Svg>
      <path d="M12 1.6 21 6.8v10.4l-9 5.2-9-5.2V6.8z" fill="#1d1d1f" />
      <path d="M12 12.4 21 6.8 12 22.4z" fill="#fff" />
      <path d="M12 12.4 3 6.8l9-5.2 9 5.2z" fill="#3a3a3d" />
    </Svg>
  ),
  asterisk: (
    <Svg>
      <g fill="none" stroke="#22b8cf" strokeWidth="1.8" strokeLinejoin="miter">
        <path d="M12 2v20M5 4.5l7 7 7-7M5 19.5V9l7 3 7-3v10.5l-7-4.5z" />
      </g>
    </Svg>
  ),
  spark: (
    <Svg>
      <defs>
        <linearGradient id="lc-wc-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bd6" />
          <stop offset="1" stopColor="#6f5aa8" />
        </linearGradient>
      </defs>
      <path d="M12 1.5C12.8 7.4 16.6 11.2 22.5 12 16.6 12.8 12.8 16.6 12 22.5 11.2 16.6 7.4 12.8 1.5 12 7.4 11.2 11.2 7.4 12 1.5z" fill="url(#lc-wc-gem)" />
    </Svg>
  ),
};

const DEFAULT_PARTS: WordChipPart[] = [
  {
    before: "Uma ferramenta para criar ",
    slot: [
      { word: "linguagens", icon: ICONS.chat },
      { word: "temas", icon: ICONS.theme },
    ],
  },
  {
    before: "visuais, personalizar ",
    slot: [
      { word: "movimento", icon: ICONS.motion },
      { word: "componentes", icon: ICONS.toggle },
      { word: "cores", icon: ICONS.swatches },
      { word: "tipografia", icon: ICONS.type },
      { word: "espaçamento", icon: ICONS.ruler },
      { word: "ícones", icon: ICONS.icons },
      { word: "estados", icon: ICONS.badge },
      { word: "efeitos", icon: ICONS.glow },
    ],
  },
  {
    before: "e montar interfaces com ",
    slot: [
      { word: "Claude", icon: ICONS.burst },
      { word: "Cursor", icon: ICONS.cube },
      { word: "Perplexity", icon: ICONS.asterisk },
      { word: "Gemini", icon: ICONS.spark },
    ],
  },
];

const CSS = `
.lc-wc-root{display:grid;justify-items:center;gap:30px;max-width:520px;text-align:center;font-family:inherit}
.lc-wc-title{padding:5px 15px 6px;border:3px solid currentColor;border-radius:999px;font-size:22px;font-weight:700;letter-spacing:-.03em;line-height:1.1}
.lc-wc-text{margin:0;font-size:21px;font-weight:480;line-height:1.62;letter-spacing:-.015em;text-wrap:balance}
.lc-wc-chip{display:inline-flex;align-items:center;gap:5px;height:31px;margin:0 1px;padding:0 9px 0 6px;vertical-align:middle;position:relative;top:-4px;border:0;border-radius:10px;background:color-mix(in srgb,currentColor 7%,transparent);color:inherit;font:inherit;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .2s ease,scale .3s cubic-bezier(.34,1.56,.64,1)}
.lc-wc-chip:hover{background:color-mix(in srgb,currentColor 11%,transparent)}
.lc-wc-chip:active{scale:.96}
.lc-wc-chip:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.lc-wc-icon{display:grid;place-items:center;width:24px;height:24px;flex:none;filter:drop-shadow(0 1.5px 1.5px rgb(0 0 0/.18));animation:lc-wc-pop .6s cubic-bezier(.34,1.7,.5,1) both}
.lc-wc-icon svg{width:100%;height:100%;overflow:visible}
.lc-wc-word{position:relative;display:inline-block;height:1.2em;line-height:1.2;text-align:left;white-space:nowrap;transition:width .42s cubic-bezier(.22,1,.36,1)}
.lc-wc-letters{display:inline-block}
.lc-wc-letters>span{display:inline-block;white-space:pre;animation:lc-wc-letter .5s cubic-bezier(.22,1,.36,1) calc(var(--i)*34ms) both}
.lc-wc-ghost{position:absolute;left:0;top:0;pointer-events:none;animation:lc-wc-ghost .32s ease-out forwards}
@keyframes lc-wc-letter{from{opacity:.12;filter:blur(3px);translate:0 1px}}
@keyframes lc-wc-ghost{to{opacity:0;filter:blur(4px)}}
@keyframes lc-wc-pop{0%{scale:.2;rotate:-25deg;opacity:0}55%{scale:1.4;rotate:6deg;opacity:1}100%{scale:1;rotate:0deg}}
@media (prefers-reduced-motion:reduce){.lc-wc-icon,.lc-wc-letters>span,.lc-wc-ghost{animation:none}.lc-wc-word{transition:none}}
`;

function Chip({ slot, index, onClick }: { slot: WordChipSlot[]; index: number; onClick: () => void }) {
  const cur = slot[index % slot.length];
  const wordRef = useRef<HTMLSpanElement>(null);
  const lettersRef = useRef<HTMLSpanElement>(null);
  const [prev, setPrev] = useState({ index, word: cur.word, ghost: "" });

  // palavra anterior vira "fantasma" que some em 320 ms (padrão de derivar estado no render)
  if (prev.index !== index) setPrev({ index, word: cur.word, ghost: prev.word });

  useEffect(() => {
    if (!prev.ghost) return;
    const t = window.setTimeout(() => setPrev((p) => ({ ...p, ghost: "" })), 340);
    return () => window.clearTimeout(t);
  }, [prev.ghost, prev.index]);

  // o chip estica até a largura da palavra nova (a largura anima por CSS)
  useLayoutEffect(() => {
    const word = wordRef.current;
    const letters = lettersRef.current;
    if (!word || !letters) return;
    // contentRect vem em tamanho de layout: o getBoundingClientRect encolhe dentro de um ancestral com transform
    const fit = (w: number) => {
      word.style.width = `${Math.ceil(w)}px`;
    };
    fit(letters.offsetWidth);
    const ro = new ResizeObserver(([e]) => fit(e.contentRect.width));
    ro.observe(letters);
    return () => ro.disconnect();
  }, [cur.word]);

  return (
    <button type="button" className="lc-wc-chip" aria-label={`${cur.word}: trocar`} onClick={onClick}>
      <span key={`i${index}`} className="lc-wc-icon" aria-hidden="true">
        {cur.icon}
      </span>
      <span ref={wordRef} className="lc-wc-word">
        <span ref={lettersRef} key={`w${index}`} className="lc-wc-letters">
          {Array.from(cur.word).map((ch, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties}>
              {ch}
            </span>
          ))}
        </span>
        {prev.ghost && prev.index === index ? (
          <span key={`g${index}`} className="lc-wc-ghost" aria-hidden="true">
            {prev.ghost}
          </span>
        ) : null}
      </span>
    </button>
  );
}

export function WordChips({ title = "Reluz", parts = DEFAULT_PARTS, after = ".", interval = 1700, className, style }: WordChipsProps) {
  const [idx, setIdx] = useState<number[]>(() => parts.map(() => 0));
  const rootRef = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const visible = useRef(true);

  const advance = useCallback((i: number) => {
    setIdx((cur) => cur.map((v, k) => (k === i ? v + 1 : v)));
  }, []);

  const n = parts.length;
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !interval || n === 0) return;
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
    });
    io.observe(el);
    const t = window.setInterval(() => {
      if (!visible.current || document.hidden) return;
      turn.current += 1;
      advance(turn.current % n);
    }, interval);
    return () => {
      window.clearInterval(t);
      io.disconnect();
    };
  }, [interval, n, advance]);

  return (
    <div ref={rootRef} className={["lc-wc-root", className].filter(Boolean).join(" ")} style={style}>
      <style>{CSS}</style>
      <span className="lc-wc-title">{title}</span>
      <div className="lc-wc-text">
        {parts.map((part, i) => (
          <span key={i}>
            {part.before}
            {part.slot.length > 0 ? <Chip slot={part.slot} index={idx[i] ?? 0} onClick={() => advance(i)} /> : null}
            {i < parts.length - 1 ? " " : ""}
          </span>
        ))}
        {after}
      </div>
    </div>
  );
}
