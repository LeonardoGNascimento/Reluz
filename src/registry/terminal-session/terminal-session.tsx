"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";

export type TerminalLine = {
  /** step: andamento (cinza). done: concluído (✓ verde). ask: pergunta final (âmbar). */
  kind: "step" | "done" | "ask";
  text: string;
  /** Detalhe em cinza ao fim da linha, ex.: "+4 −2". */
  note?: string;
};

export type TerminalSessionProps = {
  /** Texto da barra de título. */
  title?: string;
  /** Comando digitado no início (o "$" é adicionado). */
  command?: string;
  /** Linhas de saída, reveladas uma a uma depois do comando. */
  lines?: TerminalLine[];
  /** "light" ou "dark": a janela tem superfície própria nos dois temas do site. */
  tone?: "light" | "dark";
  /** Caracteres digitados por segundo. */
  typingSpeed?: number;
  /** Pausa entre as linhas de saída, em milissegundos. */
  lineDelay?: number;
  /** Recomeça depois de uma pausa. */
  loop?: boolean;
  /** Chamado quando a última linha aparece. */
  onDone?: () => void;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_LINES: TerminalLine[] = [
  { kind: "step", text: "Lendo 14 arquivos" },
  { kind: "step", text: "Achei: o token expira antes da hora" },
  { kind: "done", text: "auth/session.ts", note: "+4 −2" },
  { kind: "done", text: "32 testes passando" },
  { kind: "ask", text: "Posso abrir o PR #58" },
];

const THEMES = {
  light: {
    surface: "#ffffff",
    line: "rgb(0 0 0 / 0.08)",
    ink: "#1d1d1f",
    muted: "#86868b",
    done: "#7fa08f",
    ask: "#c2a06e",
    dots: ["#c98a84", "#c2a06e", "#7fa08f"],
    shadow: "0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 2px rgb(0 0 0 / 0.04), 0 24px 48px -28px rgb(0 0 0 / 0.2)",
  },
  dark: {
    surface: "#1c1c1f",
    line: "rgb(255 255 255 / 0.09)",
    ink: "#ecebe6",
    muted: "#8b8b92",
    done: "#8fb5a1",
    ask: "#d3b07c",
    dots: ["#b67973", "#b39468", "#7fa08f"],
    shadow: "0 0 0 1px rgb(255 255 255 / 0.05), 0 1px 2px rgb(0 0 0 / 0.3), 0 24px 48px -28px rgb(0 0 0 / 0.7)",
  },
} as const;

const MONO = '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export function TerminalSession({
  title = "~/forky",
  command = 'claude "conserta o teste de login"',
  lines = DEFAULT_LINES,
  tone = "light",
  typingSpeed = 28,
  lineDelay = 650,
  loop = false,
  onDone,
  className,
  style,
}: TerminalSessionProps) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);
  const [typed, setTyped] = useState(0);
  const [shown, setShown] = useState(0);
  const [inView, setInView] = useState(false);
  const [cycle, setCycle] = useState(0);
  const t = THEMES[tone];
  const total = command.length;
  const finished = reduced || shown >= lines.length;

  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !inView) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const wait = (fn: () => void, ms: number) => {
      timer = setTimeout(() => !cancelled && fn(), ms);
    };
    const step = Math.max(8, 1000 / Math.max(1, typingSpeed));
    const type = (i: number) => {
      setTyped(i);
      if (i < total) wait(() => type(i + 1), step * (0.7 + ((i * 7) % 5) * 0.15));
      else wait(() => reveal(1), lineDelay);
    };
    const reveal = (n: number) => {
      setShown(n);
      if (n < lines.length) {
        wait(() => reveal(n + 1), lineDelay * (lines[n - 1]?.kind === "done" ? 0.7 : 1));
      } else {
        doneRef.current?.();
        if (loop) {
          wait(() => {
            setTyped(0);
            setShown(0);
            setCycle((c) => c + 1);
          }, 3200);
        }
      }
    };
    wait(() => type(1), 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reduced, inView, total, typingSpeed, lineDelay, loop, lines, cycle]);

  const typing = !reduced && typed < total;
  const caretOnCommand = !reduced && shown === 0;
  const caretOnLast = !reduced && shown >= lines.length && lines.length > 0 && lines[lines.length - 1].kind === "ask";
  const colorOf = (k: TerminalLine["kind"]) => (k === "ask" ? t.ask : k === "step" ? t.muted : t.ink);

  const caret = (
    <span
      aria-hidden
      className="terminal-session-caret ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[0.2em]"
      style={{ background: t.ink, opacity: typing ? 1 : undefined }}
    />
  );

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={`Terminal: $ ${command}. ${lines.map((l) => l.text + (l.note ? ` ${l.note}` : "")).join(". ")}`}
      className={`w-full max-w-[480px] overflow-hidden rounded-[28px] ${className ?? ""}`}
      style={{ background: t.surface, color: t.ink, boxShadow: t.shadow, border: `1px solid ${t.line}`, ...style }}
    >
      <style>{`@keyframes terminal-session-blink{0%,49%{opacity:1}50%,100%{opacity:0}}.terminal-session-caret{animation:terminal-session-blink 1s steps(1) infinite}`}</style>
      <div className="flex items-center gap-3 px-5 py-3.5" style={{ borderBottom: `1px solid ${t.line}` }} aria-hidden>
        <div className="flex gap-1.5">
          {t.dots.map((c, i) => (
            <span key={i} className="size-2.5 rounded-full" style={{ background: c, opacity: 0.8 }} />
          ))}
        </div>
        <span className="text-[12.5px] font-semibold" style={{ color: t.muted, fontFamily: "inherit" }}>
          {title}
        </span>
      </div>
      <div aria-hidden className="overflow-x-auto px-5 py-4 text-[13px] leading-[1.7]" style={{ fontFamily: MONO }}>
        <div className="min-h-[1.7em] whitespace-pre-wrap">
          <span>$ {reduced ? command : command.slice(0, typed)}</span>
          {caretOnCommand && caret}
          {!reduced && <span className="invisible">{command.slice(typed)}</span>}
        </div>
        {lines.map((l, i) => {
          const visible = finished ? true : i < shown;
          const isLast = i === lines.length - 1;
          return (
            <motion.div
              key={`${cycle}-${i}`}
              className="min-h-[1.7em] whitespace-pre-wrap"
              style={{ color: colorOf(l.kind) }}
              initial={false}
              animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 5 }}
              transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {l.kind === "done" ? (
                <span style={{ color: t.done }}>✓</span>
              ) : l.kind === "step" ? (
                <span>●</span>
              ) : (
                <span>?</span>
              )}{" "}
              <span>{l.text}</span>
              {l.note && <span style={{ color: t.muted }}> {l.note}</span>}
              {isLast && caretOnLast && visible && caret}
            </motion.div>
          );
        })}
      </div>
      <style>{`@media (prefers-reduced-motion: reduce){.terminal-session-caret{animation:none}}`}</style>
    </div>
  );
}
