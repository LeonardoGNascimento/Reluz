"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";

export type SplitFlapProps = {
  /** Texto exibido. Vira maiúsculas; acentos do português são aceitos. */
  text: string;
  /** Número fixo de células. Completa com espaços; se o texto for maior, cresce. */
  length?: number;
  /** Duração de cada aba, em ms. Menor = mais rápido. */
  speed?: number;
  /** Atraso entre o início de uma célula e da seguinte, em ms. */
  stagger?: number;
  /** Tamanho máximo da fonte em px. Encolhe sozinho em telas estreitas. */
  size?: number;
  /** Cor do painel: escuro (padrão) ou claro. */
  tone?: "dark" | "light";
  className?: string;
  style?: CSSProperties;
};

const CHARSET = [..." ABCDEFGHIJKLMNOPQRSTUVWXYZÁÀÃÂÉÊÍÓÔÕÚÇ0123456789-.:/!?"];
const N = CHARSET.length;

function toIndex(ch: string) {
  let i = CHARSET.indexOf(ch);
  if (i >= 0) return i;
  const base = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
  i = CHARSET.indexOf(base);
  return i >= 0 ? i : 0;
}

const TONES = {
  dark: { bg: "#2b2b2f", fg: "#f2ecdc", line: "#0c0c0d", edge: "rgba(255,255,255,0.09)" },
  light: { bg: "#ffffff", fg: "#1d1d20", line: "#d4d1c9", edge: "rgba(0,0,0,0.16)" },
} as const;

type Leaf = { id: number; to: number; delay: number };

function Glyph({ ch, half }: { ch: string; half: "top" | "bottom" }) {
  return (
    <span
      aria-hidden
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: half === "top" ? 0 : "-100%",
        height: "200%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.72em",
      }}
    >
      {ch}
    </span>
  );
}

const halfBox: CSSProperties = { position: "absolute", left: 0, right: 0, height: "50%", overflow: "hidden", background: "var(--sf-bg)" };

function Cell({ target, delay, speed, instant }: { target: number; delay: number; speed: number; instant: boolean }) {
  const [shown, setShown] = useState(0);
  const [leaf, setLeaf] = useState<Leaf | null>(null);
  const [prevTarget, setPrevTarget] = useState(-1);
  const targetRef = useRef(target);

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  if (target !== prevTarget) {
    setPrevTarget(target);
    if (!leaf && shown !== target) setLeaf({ id: 1, to: (shown + 1) % N, delay });
  }

  const current = instant ? target : shown;
  const flipping = !instant && leaf;
  const from = CHARSET[current];
  const to = flipping ? CHARSET[leaf.to] : from;
  const dur = speed / 1000;

  const done = () => {
    if (!leaf) return;
    setShown(leaf.to);
    setLeaf(leaf.to !== targetRef.current ? { id: leaf.id + 1, to: (leaf.to + 1) % N, delay: 0 } : null);
  };

  return (
    <span
      aria-hidden
      style={{
        position: "relative",
        display: "block",
        width: "0.8em",
        height: "1.1em",
        perspective: "5em",
        borderRadius: "0.1em",
        boxShadow: "inset 0 0 0 1px var(--sf-edge)",
        fontWeight: 600,
        lineHeight: 1,
        color: "var(--sf-fg)",
        background: "var(--sf-bg)",
      }}
    >
      <span style={{ ...halfBox, top: 0, borderRadius: "0.1em 0.1em 0 0" }}>
        <Glyph ch={to} half="top" />
      </span>
      <span style={{ ...halfBox, bottom: 0, borderRadius: "0 0 0.1em 0.1em" }}>
        <Glyph ch={from} half="bottom" />
        {flipping && (
          <motion.span
            key={leaf.id}
            style={{ position: "absolute", inset: 0, background: "#000" }}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 0 }}
            transition={{ duration: dur, delay: leaf.delay / 1000, ease: "easeOut" }}
          />
        )}
      </span>
      {flipping && (
        <motion.span
          key={leaf.id}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: "50%",
            transformOrigin: "50% 100%",
            transformStyle: "preserve-3d",
            zIndex: 2,
          }}
          initial={{ rotateX: 0 }}
          animate={{ rotateX: -180 }}
          transition={{ duration: dur, delay: leaf.delay / 1000, ease: [0.4, 0, 0.85, 0.6] }}
          onAnimationComplete={done}
        >
          <span style={{ ...halfBox, top: 0, backfaceVisibility: "hidden", borderRadius: "0.1em 0.1em 0 0" }}>
            <Glyph ch={from} half="top" />
            <motion.span
              style={{ position: "absolute", inset: 0, background: "#000" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.45 }}
              transition={{ duration: dur / 2, delay: leaf.delay / 1000, ease: "easeIn" }}
            />
          </span>
          <span
            style={{
              ...halfBox,
              top: 0,
              backfaceVisibility: "hidden",
              transform: "rotateX(180deg)",
              borderRadius: "0.1em 0.1em 0 0",
            }}
          >
            <Glyph ch={to} half="bottom" />
          </span>
        </motion.span>
      )}
      <span
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "calc(50% - 0.5px)",
          height: 1,
          background: "var(--sf-line)",
          zIndex: 3,
        }}
      />
    </span>
  );
}

export function SplitFlap({ text, length, speed = 70, stagger = 45, size = 56, tone = "dark", className, style }: SplitFlapProps) {
  const reduced = useReducedMotion() ?? false;
  const chars = [...text.toUpperCase()];
  const count = Math.max(length ?? 0, chars.length);
  const targets = Array.from({ length: count }, (_, i) => toIndex(chars[i] ?? " "));
  const t = TONES[tone];
  const rootRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState<number | null>(null);

  useEffect(() => {
    const parent = rootRef.current?.parentElement;
    if (!parent) return;
    const measure = () => {
      const cs = getComputedStyle(parent);
      setAvail(parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  const fit = (count * 0.87).toFixed(2);
  const fontSize = avail ? `${Math.min(size, avail / Number(fit))}px` : `min(${size}px, calc((100vw - 3rem) / ${fit}))`;

  return (
    <div
      ref={rootRef}
      className={className}
      style={
        {
          display: "inline-flex",
          gap: "0.07em",
          fontSize,
          "--sf-bg": t.bg,
          "--sf-fg": t.fg,
          "--sf-line": t.line,
          "--sf-edge": t.edge,
          ...style,
        } as CSSProperties
      }
    >
      <span className="sr-only">{text}</span>
      {targets.map((tg, i) => (
        <Cell key={i} target={tg} delay={i * stagger} speed={speed} instant={reduced} />
      ))}
    </div>
  );
}
