"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type CallPillPhase = "ringing" | "active" | "ended";

export type CallPillProps = {
  /** Quem liga. */
  name: string;
  /** Linha de baixo enquanto toca. */
  subtitle?: string;
  /** Foto (URL) ou um nó. Sem nada, as iniciais. */
  avatar?: string | ReactNode;
  /** Controle de fora. Sem ele, a pílula guarda o próprio estado. */
  phase?: CallPillPhase;
  onAccept?: () => void;
  onDecline?: () => void;
  /** Depois de mostrar "encerrada", com a duração em segundos. */
  onEnd?: (seconds: number) => void;
  /** Quanto tempo "encerrada" fica na tela, em ms. */
  endedFor?: number;
  className?: string;
  style?: CSSProperties;
};

const GREEN = "#30d158";
const RED = "#ff3b30";
const SPRING = { type: "spring", stiffness: 420, damping: 38, mass: 0.9 } as const;
const PHONE =
  "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z";
const MIC = "M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12z";
const BARS = 5;
const MIN_BAR = 4;
const MAX_BAR = 22;

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

function PhoneIcon({ hangup }: { hangup?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={hangup ? { transform: "rotate(135deg)" } : undefined}>
      <path d={PHONE} fill="currentColor" />
    </svg>
  );
}

export function CallPill({ name, subtitle = "celular", avatar, phase, onAccept, onDecline, onEnd, endedFor = 1800, className, style }: CallPillProps) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState<CallPhase>("ringing");
  const eff: CallPhase = phase ?? inner;
  const [hidden, setHidden] = useState(false);
  const [secs, setSecs] = useState(0);
  const [muted, setMuted] = useState(false);
  const [prev, setPrev] = useState<CallPhase>(eff);
  if (prev !== eff) {
    setPrev(eff);
    if (eff !== "ended") setHidden(false);
    if (eff !== "ended") setSecs(0);
  }

  const secsRef = useRef(0);
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    secsRef.current = secs;
    onEndRef.current = onEnd;
  });

  // cronômetro
  useEffect(() => {
    if (eff !== "active") return;
    const start = performance.now();
    const id = window.setInterval(() => setSecs(Math.floor((performance.now() - start) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [eff]);

  // "encerrada" fica um tempo, avisa e recolhe
  useEffect(() => {
    if (eff !== "ended") return;
    const id = window.setTimeout(() => {
      onEndRef.current?.(secsRef.current);
      setHidden(true);
    }, endedFor);
    return () => window.clearTimeout(id);
  }, [eff, endedFor]);

  // voz do outro lado
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  useEffect(() => {
    const els = bars.current;
    if (eff !== "active" || reduce) {
      for (const el of els) if (el) el.style.height = `${MIN_BAR}px`;
      return;
    }
    let raf = 0;
    let amp = 0;
    let target = 0;
    let until = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now > until) {
        target = target > 0 ? 0 : 0.55 + Math.random() * 0.45;
        until = now + (target > 0 ? 500 + Math.random() * 900 : 350 + Math.random() * 700);
      }
      amp += (target - amp) * Math.min(1, dt * 14);
      const t = now / 1000;
      els.forEach((el, i) => {
        if (!el) return;
        const wave = 0.35 + 0.65 * Math.abs(Math.sin(t * 9 + i * 1.7));
        el.style.height = `${(MIN_BAR + amp * wave * (MAX_BAR - MIN_BAR)).toFixed(2)}px`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [eff, reduce]);

  const accept = () => {
    onAccept?.();
    if (phase === undefined) setInner("active");
  };
  const decline = () => {
    onDecline?.();
    if (phase === undefined) setInner("ended");
  };
  const hangup = () => {
    if (phase === undefined) setInner("ended");
    else onDecline?.();
  };

  const ringing = eff === "ringing";
  const active = eff === "active";
  const size = active ? 36 : 44;
  const spring = reduce ? { duration: 0 } : SPRING;
  const fade = reduce ? { duration: 0 } : { duration: 0.18 };
  const label = ringing ? `Chamada de ${name}` : active ? `Em chamada com ${name}` : `Chamada com ${name} encerrada`;

  const avatarNode =
    typeof avatar === "string" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={avatar} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    ) : (
      (avatar ?? initials(name))
    );

  return (
    <AnimatePresence
      onExitComplete={() => {
        if (phase === undefined) setInner("ringing");
      }}
    >
      {!hidden && (
        <motion.div
          key="pill"
          role="group"
          aria-label={label}
          className={className}
          layout
          initial={reduce ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ layout: spring, opacity: { duration: 0.22 }, scale: spring }}
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            gap: 12,
            height: 64,
            padding: "8px 8px 8px 10px",
            width: "fit-content",
            maxWidth: "100%",
            boxSizing: "border-box",
            background: "color-mix(in srgb, currentColor 7%, transparent)",
            boxShadow: "inset 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent)",
            overflow: "hidden",
            borderRadius: 32,
            ...style,
          }}
        >
          <motion.span layout="position" style={{ position: "relative", display: "grid", flex: "0 0 auto" }}>
            {ringing && (
              <motion.span
                aria-hidden="true"
                animate={reduce ? undefined : { scale: [1, 1.3], opacity: [1, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                style={{ position: "absolute", inset: -4, borderRadius: "50%", border: `2px solid ${GREEN}` }}
              />
            )}
            <motion.span
              animate={{ width: size, height: size, fontSize: size * 0.36 }}
              transition={spring}
              style={{
                display: "grid",
                placeItems: "center",
                flex: "0 0 auto",
                overflow: "hidden",
                background: "color-mix(in srgb, currentColor 16%, transparent)",
                fontWeight: 650,
                borderRadius: "50%",
              }}
            >
              {avatarNode}
            </motion.span>
          </motion.span>

          <motion.span layout="position" style={{ display: "grid", minWidth: 0, lineHeight: 1.2, marginRight: 4 }}>
            <b style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</b>
            <span style={{ fontSize: 13, opacity: 0.6, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {ringing ? subtitle : active ? clock(secs) : `encerrada · ${clock(secs)}`}
            </span>
          </motion.span>

          <>
            {ringing && (
              <motion.span
                key="ringing"
                initial={reduce ? false : { opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={fade}
                style={{ display: "flex", gap: 10, marginLeft: 8 }}
              >
                <motion.button
                  type="button"
                  aria-label="Recusar"
                  onClick={decline}
                  whileTap={reduce ? undefined : { scale: 0.92 }}
                  className={focusRing}
                  style={roundBtn(44, RED)}
                >
                  <PhoneIcon hangup />
                </motion.button>
                <motion.button
                  type="button"
                  aria-label="Atender"
                  onClick={accept}
                  whileTap={reduce ? undefined : { scale: 0.92 }}
                  className={focusRing}
                  style={roundBtn(44, GREEN)}
                >
                  <PhoneIcon />
                </motion.button>
              </motion.span>
            )}
            {active && (
              <motion.span
                key="active"
                initial={reduce ? false : { opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={fade}
                style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: 4 }}
              >
                <span aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 2.5, height: MAX_BAR }}>
                  {Array.from({ length: BARS }, (_, i) => (
                    <span
                      key={i}
                      ref={(el) => {
                        bars.current[i] = el;
                      }}
                      style={{ width: 3, height: MIN_BAR, borderRadius: 2, background: GREEN }}
                    />
                  ))}
                </span>
                <motion.button
                  type="button"
                  aria-label={muted ? "Reativar o microfone" : "Silenciar"}
                  aria-pressed={muted}
                  onClick={() => setMuted((m) => !m)}
                  whileTap={reduce ? undefined : { scale: 0.92 }}
                  className={focusRing}
                  style={{
                    display: "grid",
                    placeItems: "center",
                    width: 40,
                    height: 40,
                    padding: 0,
                    border: 0,
                    borderRadius: "50%",
                    background: `color-mix(in srgb, currentColor ${muted ? 26 : 12}%, transparent)`,
                    color: "inherit",
                    cursor: "pointer",
                    transition: "background 0.2s",
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={MIC} fill="currentColor" />
                    {muted && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
                  </svg>
                </motion.button>
                <motion.button
                  type="button"
                  aria-label="Desligar"
                  onClick={hangup}
                  whileTap={reduce ? undefined : { scale: 0.92 }}
                  className={focusRing}
                  style={roundBtn(40, RED)}
                >
                  <PhoneIcon hangup />
                </motion.button>
              </motion.span>
            )}
          </>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type CallPhase = CallPillPhase;

function roundBtn(size: number, bg: string): CSSProperties {
  return {
    display: "grid",
    placeItems: "center",
    width: size,
    height: size,
    flex: "0 0 auto",
    padding: 0,
    border: 0,
    background: bg,
    color: "#fff",
    cursor: "pointer",
    borderRadius: "50%",
  };
}
