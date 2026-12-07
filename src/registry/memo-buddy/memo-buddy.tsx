"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";

export type MemoBuddyProps = {
  /** Quem falou, na nota de voz. */
  speaker?: string;
  /** Duração da nota de voz. */
  duration?: string;
  /** Rótulo pequeno no topo da página do memo. */
  label?: string;
  /** Texto do carimbo no canto da página. */
  action?: string;
  /** Título do memo. */
  title?: string;
  /** Repete a sequência em loop. Com false, ela roda uma vez e fica no quadro final. */
  loop?: boolean;
  /** Cor de destaque (fita, carimbo, ponto de gravação). Padrão: o accent do kit. */
  accent?: string;
  className?: string;
  style?: CSSProperties;
};

type Phase = "idle" | "listen" | "think" | "open" | "write" | "stamp" | "happy" | "close";
type BarMode = "hidden" | "wave" | "calm" | "line";

// palco fixo; o conjunto inteiro escala com a largura do pai
const W = 480;
const H = 380;
const LOOP_MS = 12000;

// caderno: lombada em X (fechado X0, aberto X1), topo em TOP
const BW = 170;
const BH = 230;
const X0 = 100;
const X1 = 240;
const TOP = 80;

// barras de áudio (fechado) e linhas do texto (aberto)
const BARS = 7;
const BAR_X = 306;
const BAR_CY = 165;
const BAR_STEP = 12;
const PROFILE = [10, 18, 26, 34, 26, 18, 10];
const LINE_X = X1 + 18;
const LINE_Y = 166;
const LINE_STEP = 14.5;
const LINE_W = [136, 126, 136, 108, 132, 118, 68];

const FG = "var(--reluz-fg, #18181b)";
const MUTED = "var(--reluz-muted, #71717a)";
const SUBTLE = "var(--reluz-subtle, #f4f4f5)";
const BORDER = "var(--reluz-border, #e4e4e7)";
const BG = "var(--reluz-bg, #ffffff)";

const EYE_L = 70;
const EYE_R = 114;
const EYE_Y = 100;

const MOUTH: Record<Phase, string> = {
  idle: "M84 128 Q92 132 100 128",
  listen: "M86 128 Q92 136 98 128",
  think: "M85 130 Q92 129 99 130",
  open: "M84 128 Q92 132 100 128",
  write: "M84 128 Q92 132 100 128",
  stamp: "M84 128 Q92 132 100 128",
  happy: "M80 125 Q92 141 104 125",
  close: "M80 125 Q92 141 104 125",
};

const SPRING = { type: "spring", stiffness: 240, damping: 22 } as const;
const SOFT = { type: "spring", stiffness: 120, damping: 17 } as const;

function barHeight(i: number, tick: number): number {
  const t = tick * 0.13;
  const env = 0.55 + 0.45 * Math.sin(t * 1.1 + 0.4);
  const amp = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.3 + i * 1.7) * Math.cos(t * 0.9 + i * 0.6));
  return 6 + 30 * amp * env * (PROFILE[i] / 34);
}

export function MemoBuddy({
  speaker = "Você",
  duration = "2:34",
  label = "Memo do dia",
  action = "Nota",
  title = "Plano do offsite em Lisboa",
  loop = true,
  accent = "var(--reluz-accent, currentColor)",
  className,
  style,
}: MemoBuddyProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [phaseState, setPhase] = useState<Phase>("idle");
  const [tick, setTick] = useState(0);
  const [blink, setBlink] = useState(false);
  const [labelN, setLabelN] = useState(0);
  const [titleN, setTitleN] = useState(0);

  const phase: Phase = reduced ? "happy" : phaseState;

  // abertura da capa: 0 fechado, 1 aberto (mola); tudo que gira ou desliza deriva dele
  const p = useMotionValue(0);
  const coverX = useTransform(p, (v) => 1 - 2 * v);
  const spineX = useTransform(p, (v) => X0 + (X1 - X0) * v);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, el.clientWidth / W));
      setMounted(true);
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  // roteiro
  useEffect(() => {
    if (!mounted || !inView || reduced) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const intervals: ReturnType<typeof setInterval>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    const typeIn = (set: (n: number) => void, text: string, ms: number, step: number) => {
      at(ms, () => {
        let n = 0;
        const id = setInterval(() => {
          n += 1;
          set(n);
          if (n >= text.length) clearInterval(id);
        }, step);
        intervals.push(id);
      });
    };
    const play = () => {
      setPhase("idle");
      setLabelN(0);
      setTitleN(0);
      at(300, () => setPhase("listen"));
      at(3700, () => setPhase("think"));
      at(5400, () => setPhase("open"));
      at(6500, () => setPhase("write"));
      typeIn(setLabelN, label, 6750, 45);
      typeIn(setTitleN, title, 7350, 36);
      at(8650, () => setPhase("stamp"));
      at(9100, () => setPhase("happy"));
      if (loop) {
        at(10700, () => setPhase("close"));
        at(LOOP_MS, play);
      }
    };
    play();
    return () => {
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
    };
  }, [mounted, inView, reduced, loop, label, title]);

  // capa
  const openTarget = phase === "open" || phase === "write" || phase === "stamp" || phase === "happy" ? 1 : 0;
  useEffect(() => {
    if (reduced) {
      p.set(openTarget);
      return;
    }
    const c = animate(p, openTarget, { type: "spring", stiffness: 62, damping: 13, mass: 1 });
    return () => c.stop();
  }, [openTarget, reduced, p]);

  // pulso do áudio (só enquanto ouve)
  useEffect(() => {
    if (!mounted || !inView || reduced || phase !== "listen") return;
    const id = setInterval(() => setTick((t) => t + 1), 130);
    return () => clearInterval(id);
  }, [mounted, inView, reduced, phase]);

  // piscadas
  useEffect(() => {
    if (!mounted || !inView || reduced) return;
    let t1: ReturnType<typeof setTimeout>;
    let t2: ReturnType<typeof setTimeout>;
    const next = () => {
      t1 = setTimeout(() => {
        setBlink(true);
        t2 = setTimeout(() => {
          setBlink(false);
          next();
        }, 130);
      }, 1900 + Math.random() * 2200);
    };
    next();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mounted, inView, reduced]);

  const inst = reduced ? { duration: 0 } : undefined;
  const listening = phase === "listen";
  const thinking = phase === "think";
  const happy = phase === "happy" || phase === "close";
  const barMode: BarMode =
    phase === "listen"
      ? "wave"
      : phase === "think" || phase === "open"
        ? "calm"
        : phase === "write" || phase === "stamp" || phase === "happy"
          ? "line"
          : "hidden";
  const textOn = phase === "write" || phase === "stamp" || phase === "happy";
  const stampOn = phase === "stamp" || phase === "happy";
  const tagOn = listening || thinking;

  const env = 0.55 + 0.45 * Math.sin(tick * 0.13 * 1.1 + 0.4);
  const sway = listening ? (tick % 2 ? 1 : -1) * (3 + 7 * env) : 0;
  const tilt = thinking ? -4 : 0;

  const eyeLook = listening ? { x: 6, y: -2 } : phase === "open" || phase === "write" || phase === "stamp" ? { x: 5, y: 3 } : { x: 0, y: 0 };
  const eyeRy = blink && !thinking && !happy ? 1.2 : listening ? 10 : thinking ? 3.6 : 9;
  const eyeRx = thinking ? 3.6 : 6.5;

  const typed = (text: string, n: number) => (reduced ? text.length : n);
  const typedNodes = (text: string, n: number) => (
    <>
      <span>{text.slice(0, typed(text, n))}</span>
      <span style={{ opacity: 0 }}>{text.slice(typed(text, n))}</span>
    </>
  );

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: "relative", width: "100%", maxWidth: W, aspectRatio: `${W} / ${H}`, color: FG, ...style }}
      role="img"
      aria-label={`${speaker} gravou uma nota de voz de ${duration}; o caderninho a ouve e a transcreve no memo "${title}" (${label}), carimbado como ${action}`}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: H,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
          opacity: mounted ? 1 : 0,
          transition: "opacity .5s",
          fontFamily: "inherit",
        }}
      >
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }} fill="none">
          <path d={`M54 ${TOP + BH + 12}H${W - 54}`} stroke={BORDER} strokeWidth="1.5" strokeLinecap="round" />

          {/* caderno: respira, inclina e abre na lombada */}
          <motion.g
            style={{ originX: 0.5, originY: 1 }}
            animate={reduced ? { scale: 1 } : { scale: [1, 1.015, 1] }}
            transition={reduced ? inst : { duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <motion.g style={{ originX: 0.5, originY: 1 }} animate={{ rotate: tilt }} transition={inst ?? SOFT}>
              <g transform={`translate(0 ${TOP})`}>
                <motion.g style={{ x: spineX }}>
                  {/* páginas: espiam na borda do caderno fechado e viram a página da direita */}
                  <rect x="4" y="5" width={BW} height={BH - 3} rx="8" fill={BG} stroke={FG} strokeWidth="2" />
                  <path d={`M${BW + 1} 14V${BH - 6}`} stroke={FG} strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />
                  <path d={`M${BW - 4} ${BH + 2}H10`} stroke={FG} strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />

                  {/* fita marcadora: balança no ritmo do áudio */}
                  <motion.g style={{ originX: 0.5, originY: 1 }} animate={{ rotate: sway }} transition={inst ?? { type: "spring", stiffness: 260, damping: 11 }}>
                    <path d="M118 8V-26L124 -20L130 -26V8Z" fill={accent} />
                  </motion.g>

                  {/* capa: gira em torno da lombada */}
                  <motion.g style={{ scaleX: coverX, originX: 0, originY: 0 }}>
                    <rect x="1" y="1" width={BW - 2} height={BH - 2} rx="9" fill={SUBTLE} stroke={FG} strokeWidth="2" />
                    <path d={`M17 8V${BH - 8}`} stroke={FG} strokeWidth="1.4" strokeDasharray="5 6" strokeLinecap="round" opacity="0.55" />
                    <path d={`M146 1V${BH - 1}`} stroke={FG} strokeWidth="1.6" opacity="0.7" />

                    {/* rosto */}
                    <motion.g animate={thinking ? { x: [-6, 6, -6], y: -5 } : eyeLook} transition={thinking ? { duration: 1.7, repeat: Infinity, ease: "easeInOut" } : (inst ?? SPRING)}>
                      <motion.ellipse cx={EYE_L} cy={EYE_Y} fill={FG} animate={{ rx: eyeRx, ry: eyeRy, opacity: happy ? 0 : 1 }} transition={inst ?? { type: "spring", stiffness: 420, damping: 26 }} />
                      <motion.ellipse cx={EYE_R} cy={EYE_Y} fill={FG} animate={{ rx: eyeRx, ry: eyeRy, opacity: happy ? 0 : 1 }} transition={inst ?? { type: "spring", stiffness: 420, damping: 26 }} />
                      <motion.path
                        d={`M${EYE_L - 7.5} ${EYE_Y + 3}Q${EYE_L} ${EYE_Y - 9} ${EYE_L + 7.5} ${EYE_Y + 3}`}
                        stroke={FG}
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        animate={{ opacity: happy ? 1 : 0 }}
                        transition={inst ?? { duration: 0.2 }}
                      />
                      <motion.path
                        d={`M${EYE_R - 7.5} ${EYE_Y + 3}Q${EYE_R} ${EYE_Y - 9} ${EYE_R + 7.5} ${EYE_Y + 3}`}
                        stroke={FG}
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        animate={{ opacity: happy ? 1 : 0 }}
                        transition={inst ?? { duration: 0.2 }}
                      />
                    </motion.g>
                    <motion.path d={MOUTH.idle} stroke={FG} strokeWidth="2.4" strokeLinecap="round" animate={{ d: MOUTH[phase] }} transition={inst ?? SPRING} />

                    {/* etiqueta da capa */}
                    <rect x="52" y="172" width="80" height="34" rx="6" fill={BG} stroke={BORDER} strokeWidth="1.5" />
                    <path d="M62 184H108M62 194H90" stroke={MUTED} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
                  </motion.g>
                </motion.g>
              </g>
            </motion.g>
          </motion.g>
          {/* barras do áudio que viram as linhas do texto */}
          {Array.from({ length: BARS }, (_, i) => {
            const h = barHeight(i, tick);
            const target =
              barMode === "line"
                ? { x: LINE_X, y: LINE_Y + i * LINE_STEP, width: LINE_W[i], height: 3, opacity: 0.3 }
                : barMode === "wave"
                  ? { x: BAR_X + i * BAR_STEP, y: BAR_CY - h / 2, width: 4, height: h, opacity: 1 }
                  : barMode === "calm"
                    ? { x: BAR_X + i * BAR_STEP, y: BAR_CY - 2.5, width: 4, height: 5, opacity: 0.9 }
                    : { x: BAR_X + i * BAR_STEP, y: BAR_CY, width: 4, height: 0, opacity: 0 };
            const trans =
              inst ??
              (barMode === "line"
                ? { type: "spring" as const, stiffness: 120, damping: 17, delay: i * 0.07 }
                : barMode === "wave"
                  ? { type: "spring" as const, stiffness: 420, damping: 24 }
                  : { type: "spring" as const, stiffness: 150, damping: 18, delay: barMode === "hidden" ? (BARS - i) * 0.03 : 0 });
            return (
              <motion.rect
                key={i}
                rx="1.5"
                fill={FG}
                initial={{ x: BAR_X + i * BAR_STEP, y: BAR_CY, width: 4, height: 0, opacity: 0 }}
                animate={target}
                transition={trans}
              />
            );
          })}

        </svg>

        {/* etiqueta de quem falou */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: tagOn ? 1 : 0, y: tagOn ? 0 : 6 }}
          transition={inst ?? SPRING}
          style={{
            position: "absolute",
            left: BAR_X - 2,
            top: BAR_CY + 34,
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            height: 24,
            padding: "0 11px 0 9px",
            borderRadius: 999,
            border: `1.5px solid ${BORDER}`,
            background: BG,
            fontSize: 12,
            lineHeight: 1,
            color: MUTED,
            whiteSpace: "nowrap",
          }}
        >
          <motion.span
            style={{ width: 7, height: 7, borderRadius: "50%", background: accent, flex: "none" }}
            animate={listening && !reduced ? { scale: [1, 0.55, 1] } : { scale: 1 }}
            transition={listening && !reduced ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
          />
          <span>
            {speaker} · {duration}
          </span>
        </motion.div>

        {/* texto da página: se escreve linha a linha */}
        <div
          style={{
            position: "absolute",
            left: LINE_X,
            top: TOP + 20,
            width: 136,
            opacity: textOn || reduced ? 1 : 0,
            transition: textOn || reduced ? "none" : "opacity .35s",
          }}
        >
          <div style={{ fontSize: 11.5, lineHeight: "16px", color: MUTED }}>
            {typedNodes(label, labelN)}
          </div>
          <div style={{ marginTop: 4, fontSize: 14, lineHeight: "18px", fontWeight: 650, letterSpacing: "-0.01em", color: FG, minHeight: 36 }}>
            {typedNodes(title, titleN)}
          </div>
        </div>

        {/* carimbo da ação */}
        <motion.div
          initial={{ opacity: 0, scale: 1.8, rotate: -14 }}
          animate={stampOn || reduced ? { opacity: 1, scale: 1, rotate: -5 } : { opacity: 0, scale: 1.8, rotate: -14 }}
          transition={inst ?? { type: "spring", stiffness: 420, damping: 15 }}
          style={{
            position: "absolute",
            left: X1 + BW - 22 - 76,
            top: TOP + BH - 38,
            minWidth: 76,
            textAlign: "center",
            padding: "4px 10px",
            borderRadius: 6,
            border: `1.5px solid ${accent}`,
            boxShadow: `inset 0 0 0 2.5px ${BG}, inset 0 0 0 3.5px ${accent}`,
            color: accent,
            fontSize: 12.5,
            fontWeight: 650,
            letterSpacing: "0.01em",
            lineHeight: "16px",
            whiteSpace: "nowrap",
          }}
        >
          {action}
        </motion.div>
      </div>
    </div>
  );
}
