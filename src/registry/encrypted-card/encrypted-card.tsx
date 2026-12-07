"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  motion,
} from "motion/react";

export type EncryptedCardProps = {
  /** Palavra grande no centro, sobre o disco. */
  label?: string;
  /** Título pequeno abaixo da área de efeito. */
  heading?: string;
  /** Texto da pílula no rodapé. */
  caption?: string;
  /** Cor inicial do degradê revelado pelo ponteiro. */
  from?: string;
  /** Cor final do degradê revelado pelo ponteiro. */
  to?: string;
  /** Raio da zona de revelação em torno do ponteiro, em px. */
  radius?: number;
  /** Quantidade de caracteres da matriz embaralhada. */
  characters?: number;
  className?: string;
  style?: CSSProperties;
};

const CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+";

function scramble(n: number) {
  let out = "";
  for (let i = 0; i < n; i++)
    out += CHARS[Math.floor(Math.random() * CHARS.length)];
  return out;
}

export function EncryptedCard({
  label = "SEGURO",
  heading = "Segurança corporativa",
  caption = "Explorar infraestrutura cifrada",
  from = "#22c55e",
  to = "#1d4ed8",
  radius = 250,
  characters = 1500,
  className,
  style,
}: EncryptedCardProps) {
  const reduce = useReducedMotion();
  const areaRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [text, setText] = useState("");
  const raf = useRef(0);

  // gerado só no cliente: Math.random no render quebraria a hidratação
  useEffect(() => {
    const id = requestAnimationFrame(() => setText(scramble(characters)));
    return () => cancelAnimationFrame(id);
  }, [characters]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Se o elemento pai tem altura/largura limitadas (palco de prévia, celular), o cartão
  // encolhe proporcionalmente em vez de ser cortado. Pai sem limite = escala 1.
  useLayoutEffect(() => {
    const el = rootRef.current;
    const parent = wrapRef.current?.parentElement;
    if (!el || !parent) return;
    const measure = () => {
      const cs = getComputedStyle(parent);
      const availH =
        parent.clientHeight -
        parseFloat(cs.paddingTop) -
        parseFloat(cs.paddingBottom);
      const availW =
        parent.clientWidth -
        parseFloat(cs.paddingLeft) -
        parseFloat(cs.paddingRight);
      const k = Math.min(availH / el.offsetHeight, availW / el.offsetWidth, 1);
      setNatural({ w: el.offsetWidth, h: el.offsetHeight });
      setFit(Number.isFinite(k) && k > 0.3 ? k : k > 0 ? 0.3 : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  const mask = useMotionTemplate`radial-gradient(${radius}px at ${x}px ${y}px, white, transparent)`;

  const move = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const el = areaRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const k = el.offsetWidth / r.width; // desfaz a escala de encaixe
      x.set((e.clientX - r.left) * k);
      y.set((e.clientY - r.top) * k);
      if (reduce) return;
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => setText(scramble(characters)));
    },
    [x, y, reduce, characters],
  );

  return (
    <div
      ref={wrapRef}
      className={`w-fit ${className ?? ""}`}
      style={{
        ...style,
        ...(fit < 1
          ? { width: natural.w * fit, height: natural.h * fit }
          : null),
      }}
    >
      <div
        ref={rootRef}
        className="flex w-96 origin-top-left flex-col items-stretch border border-current/20 p-4"
        style={fit < 1 ? { transform: `scale(${fit})` } : undefined}
      >
        <div
          ref={areaRef}
          data-ec-root
          onPointerEnter={move}
          onPointerMove={move}
          className="group/card relative m-0.5 flex aspect-[346/441] w-[calc(100%-4px)] items-center justify-center overflow-hidden rounded-3xl"
          style={{ touchAction: "pan-y" }}
        >
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <motion.div
              className="absolute inset-0 rounded-2xl opacity-0 backdrop-blur-xl transition duration-500 group-hover/card:opacity-100"
              style={{
                backgroundImage: `linear-gradient(to right, ${from}, ${to})`,
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            />
            <motion.div
              className="absolute inset-0 rounded-2xl opacity-0 mix-blend-overlay group-hover/card:opacity-100"
              style={{ maskImage: mask, WebkitMaskImage: mask }}
            >
              <p className="absolute inset-x-0 h-full font-mono text-xs font-bold break-words whitespace-pre-wrap text-white">
                {text}
              </p>
            </motion.div>
          </div>

          <div className="relative z-10 flex size-44 items-center justify-center rounded-full text-4xl font-bold">
            <div className="absolute size-full rounded-full bg-white/80 blur-sm dark:bg-black/80" />
            <span className="z-20 text-black dark:text-white">{label}</span>
          </div>
        </div>

        <h2 className="mt-4 pl-2 text-sm font-light tracking-widest uppercase">
          {heading}
        </h2>
        <p className="mt-2 flex justify-center rounded-full border border-current/20 px-4 py-1 text-sm font-light transition duration-200 hover:bg-current/10">
          {caption}
        </p>
      </div>
    </div>
  );
}
