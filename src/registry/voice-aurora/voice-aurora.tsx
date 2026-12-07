"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type RefObject,
} from "react";

/* ------------------------------------------------------------------ */
/* Aurora: canvas 2D com colunas de luz que sobem do pé do componente. */
/* ------------------------------------------------------------------ */

const PALETTE: [number, number, number, number][] = [
  [0.0, 255, 176, 122],
  [0.13, 255, 122, 217],
  [0.3, 169, 139, 255],
  [0.46, 108, 143, 255],
  [0.62, 95, 240, 192],
  [0.82, 255, 130, 160],
  [1.0, 255, 180, 138],
];

function paletteAt(u: number): [number, number, number] {
  const x = ((u % 1) + 1) % 1;
  for (let i = 1; i < PALETTE.length; i++) {
    const b = PALETTE[i];
    if (x <= b[0]) {
      const a = PALETTE[i - 1];
      const k = (x - a[0]) / (b[0] - a[0] || 1);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
  }
  return [255, 180, 138];
}

/** Nível simulado (0–1), usado quando não vem áudio real. */
function simulated(t: number) {
  return 0.5 + 0.5 * (Math.sin(t * 1.9) * 0.5 + Math.sin(t * 3.1 + 1) * 0.3 + Math.sin(t * 5.3 + 2) * 0.2);
}

type GetLevel = (t: number) => number;

function useAurora(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  getLevel: GetLevel,
  seed: number,
  columns: number,
  reach: number,
) {
  const levelRef = useRef(getLevel);
  useEffect(() => {
    levelRef.current = getLevel;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let lvl = 0;
    let last = performance.now();
    let clock = seed * 7.3;

    const params = Array.from({ length: columns }, (_, i) => ({
      f: 0.35 + ((i * 0.6180339 + seed) % 1) * 0.9,
      p: ((i * 2.399 + seed * 3.1) % (Math.PI * 2)),
      g: 0.6 + ((i * 0.7548 + seed) % 1) * 0.9,
      q: ((i * 1.713 + seed) % (Math.PI * 2)),
    }));

    const resize = () => {
      // tamanho de layout: o rect encolhe dentro de um ancestral com transform
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(host.clientWidth));
      h = Math.max(1, Math.round(host.clientHeight));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    const draw = (dt: number) => {
      clock += dt;
      const target = Math.min(1, Math.max(0, levelRef.current(clock)));
      lvl += (target - lvl) * Math.min(1, dt * (target > lvl ? 8 : 3.5));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const drift = 0.025 * Math.sin(clock * 0.31 + seed);

      // faixa de rodapé: o brilho que sempre aparece na borda
      const rimH = 6 + h * 0.03 * lvl;
      const rim = ctx.createLinearGradient(0, 0, w, 0);
      for (let s = 0; s <= 6; s++) {
        const c = paletteAt(s / 6 + drift);
        rim.addColorStop(s / 6, `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${0.05 + 0.24 * lvl})`);
      }
      ctx.fillStyle = rim;
      ctx.fillRect(0, h - rimH, w, rimH);

      // véu pastel que sobe por trás das colunas
      for (let i = 0; i < 4; i++) {
        const u = (i + 0.5) / 4;
        const x = u * w + Math.sin(clock * (0.22 + i * 0.07) + seed * 2 + i * 1.7) * w * 0.12;
        const c = paletteAt(u + drift);
        ctx.save();
        ctx.translate(x, h);
        ctx.scale(w * 0.3, h * reach * (0.45 + 0.45 * lvl));
        const wg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        const wc = `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
        wg.addColorStop(0, `rgba(${wc},${0.02 + 0.2 * lvl})`);
        wg.addColorStop(1, `rgba(${wc},0)`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(0, 0, 1, Math.PI, 0);
        ctx.fill();
        ctx.restore();
      }

      // colunas de luz: faixas verticais de borda macia (três retângulos empilhados)
      const step = w / columns;
      for (let i = 0; i < columns; i++) {
        const pr = params[i];
        const x = (i + 0.5) * step + Math.sin(clock * pr.f * 0.5 + pr.p) * step * 0.12;
        const n = 0.5 + 0.5 * Math.sin(clock * pr.g * 1.1 + pr.q);
        const colH = h * reach * (0.14 + 0.5 * lvl * (0.3 + 0.7 * n));
        const c = paletteAt((i + 0.5) / columns + drift);
        const col = `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
        const g = ctx.createLinearGradient(0, h, 0, h - colH);
        const k = 0.3 + 0.7 * lvl;
        const edge = 0.75 + 0.25 * Math.sin(((i + 0.5) / columns) * Math.PI);
        g.addColorStop(0, `rgba(${col},${0.85 * k * edge})`);
        g.addColorStop(0.14, `rgba(${col},${0.5 * k * lvl})`);
        g.addColorStop(0.45, `rgba(${col},${0.16 * k * lvl})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        for (const f of [1.1, 0.85, 0.6, 0.35]) {
          const bw = step * f;
          ctx.fillRect(x - bw / 2, h - colH, bw, colH);
        }
      }

      // domos coloridos na base
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        const x = (0.1 + u * 0.8) * w + Math.sin(clock * (0.3 + i * 0.11) + seed + i) * w * 0.07;
        const c = paletteAt(0.1 + u * 0.8 + drift);
        const rx = w * (0.13 + 0.05 * lvl);
        const ry = h * reach * (0.06 + 0.24 * lvl * (0.6 + 0.4 * Math.sin(clock * 1.3 + i * 1.9)));
        ctx.save();
        ctx.translate(x, h);
        ctx.scale(rx, Math.max(2, ry));
        const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        const col = `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
        rg.addColorStop(0, `rgba(${col},${(i === 4 ? 0.24 : 0.05) + 0.22 * lvl})`);
        rg.addColorStop(0.55, `rgba(${col},${(i === 4 ? 0.1 : 0.02) + 0.1 * lvl})`);
        rg.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, 1, Math.PI, 0);
        ctx.fill();
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(dt);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf || reduced) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    resize();
    if (reduced) {
      lvl = Math.min(1, Math.max(0, levelRef.current(3)));
      draw(0.016);
    } else start();

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(0);
    });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [canvasRef, seed, columns, reach]);
}

/* ------------------------------------------------------------------ */
/* CSS (um bloco só; a classe lva-* evita colisão)                     */
/* ------------------------------------------------------------------ */

const CSS = `
.lva-card,.lva-rec,.lva-ask{position:relative;isolation:isolate;overflow:hidden;font-family:inherit;color:light-dark(#18181b,#ececee);background:light-dark(#fff,#101010);box-shadow:inset 0 0 0 1px light-dark(rgb(0 0 0/.07),rgb(255 255 255/.045)),0 18px 40px -24px light-dark(rgb(0 0 0/.25),rgb(0 0 0/.8));-webkit-tap-highlight-color:transparent}
.lva-glow{position:absolute;inset:-14px;z-index:-1;width:calc(100% + 28px);height:calc(100% + 28px);filter:blur(5px);pointer-events:none}
.lva-glow-host{position:absolute;inset:-14px;z-index:-1;pointer-events:none}
.lva-glow-host canvas{display:block;width:100%;height:100%;filter:blur(5px)}
.lva-card{border-radius:44px;max-width:100%}
.lva-text{position:absolute;left:50%;color:light-dark(#27272a,#d6d6d8);width:252px;max-width:calc(100% - 40px);margin:0;translate:-50% 50%;display:grid;font-size:16px;line-height:23px;letter-spacing:-.005em;text-align:center}
.lva-text>span{grid-area:1/1;align-self:center;transition:opacity .45s ease,filter .45s ease}
.lva-hold{color:light-dark(#9a9aa0,#6c6c70);opacity:0;filter:blur(3px)}
.lva-hold.is-on{opacity:1;filter:none}
.lva-words{opacity:0;filter:blur(4px)}
.lva-words.is-on{opacity:1;filter:none}
.lva-word{animation:lva-in .42s ease both}
@keyframes lva-in{from{opacity:0;filter:blur(5px);color:light-dark(#8a8a90,#8d8d92)}}
.lva-bar{position:absolute;left:26px;right:26px;bottom:39px;display:flex;align-items:center;gap:15px}
.lva-gap{flex:1}
.lva-pill,.lva-round{display:inline-flex;align-items:center;justify-content:center;height:35px;border:0;border-radius:999px;background:light-dark(rgb(0 0 0/.05),rgb(255 255 255/.075));box-shadow:inset 0 0 0 1px light-dark(rgb(0 0 0/.05),rgb(255 255 255/.05));-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:inherit;font:inherit;cursor:pointer;transition:background .2s ease,scale .25s cubic-bezier(.34,1.56,.64,1)}
.lva-pill{gap:7px;padding:0 13px 0 16px;font-size:12.5px;font-weight:450;color:light-dark(#3f3f46,#d6d6da)}
.lva-pill svg{opacity:.55}
.lva-round{width:35px;flex:none}
.lva-pill:hover,.lva-round:hover{background:light-dark(rgb(0 0 0/.08),rgb(255 255 255/.12))}
.lva-pill:active,.lva-round:active{scale:.94}
.lva-pill:focus-visible,.lva-round:focus-visible,.lva-rec-stop:focus-visible{outline:2px solid light-dark(#18181b,#fff);outline-offset:2px}
.lva-rec{display:flex;align-items:center;height:71px;border-radius:999px;background:light-dark(#fff,#191919);max-width:100%}
.lva-rec-mic{display:grid;place-items:center;width:68px;flex:none;color:light-dark(#52525b,#c9c9cc)}
.lva-rec-time{flex:1;margin-right:4px;font-size:25px;font-weight:400;letter-spacing:.01em;font-variant-numeric:tabular-nums;color:light-dark(#71717a,#8e8e93);text-align:center}
.lva-rec-stop{display:grid;place-items:center;width:48px;height:48px;margin-right:12px;flex:none;border:0;border-radius:50%;background:light-dark(#f1f1f2,#2f2f30);box-shadow:inset 0 1px 0 light-dark(#fff,rgb(255 255 255/.08)),inset 0 0 0 1px light-dark(rgb(0 0 0/.06),rgb(255 255 255/.05)),0 6px 14px -6px rgb(0 0 0/.6);cursor:pointer;transition:scale .25s cubic-bezier(.34,1.56,.64,1)}
.lva-rec-stop span{width:18px;height:18px;border-radius:4px;background:light-dark(#71717a,#969696);transition:border-radius .3s ease,scale .3s ease,background .3s ease}
.lva-rec-stop.is-off span{border-radius:50%;scale:.8;background:#ff453a}
.lva-rec-stop:active{scale:.92}
.lva-ask{display:grid;height:94px;padding:0 12px 12px 9px;border-radius:16px;background:light-dark(#fff,#181818);max-width:100%}
.lva-ask-input{align-self:start;min-width:0;margin:13px 0 0 4px;padding:0;border:0;outline:0;background:none;color:inherit;font:inherit;font-size:13.5px;line-height:24px}
.lva-ask-input::placeholder{color:light-dark(#a1a1aa,#454548)}
.lva-ask-bar{align-self:end;display:flex;align-items:center;gap:9px}
.lva-pill.is-sm{height:33px;padding:0 11px 0 13px;font-size:12.5px}
.lva-round.is-sm{width:33px;height:33px}
@media (prefers-reduced-motion:reduce){.lva-word{animation-name:lva-fade}.lva-text>span{transition:none}@keyframes lva-fade{from{opacity:0}}}
`;

function Chevron() {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function MicIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" />
    </svg>
  );
}

function CrossIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function Glow({ getLevel, seed, columns, reach = 1 }: { getLevel: GetLevel; seed: number; columns: number; reach?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useAurora(ref, getLevel, seed, columns, reach);
  return (
    <span className="lva-glow-host" aria-hidden="true">
      <canvas ref={ref} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* VoiceAurora: o cartão                                               */
/* ------------------------------------------------------------------ */

export type VoiceAuroraProps = {
  /** A frase que aparece palavra a palavra. */
  phrase?: string;
  /** Texto de espera, mostrado antes da frase. */
  placeholder?: string;
  /** Rótulo do seletor de agente. */
  agent?: string;
  /** Repete a cena sozinho; sem isso, roda ao tocar no microfone. */
  autoPlay?: boolean;
  /** Nível de voz real (0 a 1), por exemplo de um AnalyserNode. Quando vem, manda na aurora. */
  level?: number;
  onMic?: () => void;
  onClose?: () => void;
  onAgent?: () => void;
  className?: string;
  style?: CSSProperties;
};

type Phase = "hold" | "speak" | "rest";

export function VoiceAurora({
  phrase = "Põe um timer de dez minutos e me lembra de regar as plantas",
  placeholder = "Como posso te ajudar?",
  agent = "Agente (auto)",
  autoPlay = true,
  level,
  onMic,
  onClose,
  onAgent,
  className,
  style,
}: VoiceAuroraProps) {
  const words = phrase.split(" ").filter(Boolean);
  const [phaseState, setPhase] = useState<Phase>("hold");
  const [countState, setCount] = useState(0);
  const [reduced, setReduced] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const wordCount = words.length;
  const phase: Phase = reduced ? "speak" : phaseState;
  const count = reduced ? wordCount : countState;

  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const play = useCallback(
    (loop: boolean) => {
      clear();
      const at = (ms: number, fn: () => void) => {
        timers.current.push(setTimeout(fn, ms));
      };
      const run = () => {
        setPhase("hold");
        setCount(0);
        const t0 = 1250;
        at(t0, () => setPhase("speak"));
        for (let i = 0; i < wordCount; i++) at(t0 + 450 + i * 235, () => setCount(i + 1));
        const end = t0 + 450 + wordCount * 235 + 1900;
        at(end, () => setPhase("rest"));
        at(end + 900, () => {
          setPhase("hold");
          setCount(0);
        });
        if (loop) at(end + 900 + 1500, run);
      };
      run();
    },
    [clear, wordCount],
  );

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (reduced) return;
    if (autoPlay) play(true);
    else {
      clear();
      timers.current.push(
        setTimeout(() => {
          setPhase("hold");
          setCount(0);
        }, 0),
      );
    }
    return clear;
  }, [autoPlay, reduced, play, clear]);

  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  });
  const levelProp = useRef(level);
  useEffect(() => {
    levelProp.current = level;
  });
  const getLevel = useCallback((t: number) => {
    if (levelProp.current !== undefined) return levelProp.current;
    const p = phaseRef.current;
    if (p === "speak") return 0.55 + 0.45 * simulated(t);
    return p === "hold" ? 0.06 : 0.04;
  }, []);

  return (
    <div className={`lva-card${className ? ` ${className}` : ""}`} style={{ width: 320, height: 330, ...style }}>
      <style>{CSS}</style>
      <Glow getLevel={getLevel} seed={1} columns={7} />
      <p className="lva-text" aria-live="polite" style={{ bottom: "53.6%" }}>
        <span className={`lva-hold${phase === "hold" ? " is-on" : ""}`}>{placeholder}</span>
        <span className={`lva-words${phase === "speak" ? " is-on" : ""}`}>
          {words.slice(0, count).map((w, i) => (
            <span key={i} className="lva-word">
              {i === 0 ? w : ` ${w}`}
            </span>
          ))}
        </span>
      </p>
      <div className="lva-bar">
        <button type="button" className="lva-pill" onClick={onAgent}>
          {agent}
          <Chevron />
        </button>
        <span className="lva-gap" />
        <button
          type="button"
          className="lva-round"
          aria-label="Falar"
          onClick={() => {
            if (!reduced) play(autoPlay);
            onMic?.();
          }}
        >
          <MicIcon />
        </button>
        <button type="button" className="lva-round" aria-label="Parar" onClick={onClose}>
          <CrossIcon />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* VoiceRecorder: pílula de gravação                                   */
/* ------------------------------------------------------------------ */

export type VoiceRecorderProps = {
  /** Nível de voz real (0 a 1). Sem ele, um nível plausível é simulado. */
  level?: number;
  /** Largura em pixels. */
  width?: number;
  onStop?: (recording: boolean) => void;
  className?: string;
  style?: CSSProperties;
};

function mmss(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function VoiceRecorder({ level, width = 242, onStop, className, style }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(true);
  const [secs, setSecs] = useState(0);
  const recRef = useRef(recording);
  const levelProp = useRef(level);
  useEffect(() => {
    recRef.current = recording;
    levelProp.current = level;
  });

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const getLevel = useCallback((t: number) => {
    if (!recRef.current) return 0.04;
    if (levelProp.current !== undefined) return levelProp.current;
    return 0.4 + 0.35 * simulated(t);
  }, []);

  return (
    <div className={`lva-rec${className ? ` ${className}` : ""}`} style={{ width, ...style }}>
      <style>{CSS}</style>
      <Glow getLevel={getLevel} seed={2} columns={6} reach={1.3} />
      <span className="lva-rec-mic" aria-hidden="true">
        <MicIcon size={22} />
      </span>
      <span className="lva-rec-time" role="timer" aria-live="off">
        {mmss(secs)}
      </span>
      <button
        type="button"
        className={`lva-rec-stop${recording ? "" : " is-off"}`}
        aria-label={recording ? "Parar gravação" : "Retomar gravação"}
        onClick={() => {
          const next = !recording;
          setRecording(next);
          onStop?.(next);
        }}
      >
        <span />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* VoiceAsk: campo de pergunta                                         */
/* ------------------------------------------------------------------ */

export type VoiceAskProps = {
  placeholder?: string;
  agent?: string;
  level?: number;
  width?: number;
  onSubmit?: (value: string) => void;
  onMic?: () => void;
  onClose?: () => void;
  onAgent?: () => void;
  onAttach?: () => void;
  className?: string;
  style?: CSSProperties;
};

export function VoiceAsk({
  placeholder = "Pergunte qualquer coisa..",
  agent = "Agente",
  level,
  width = 336,
  onSubmit,
  onMic,
  onClose,
  onAgent,
  onAttach,
  className,
  style,
}: VoiceAskProps) {
  const [value, setValue] = useState("");
  const [focus, setFocus] = useState(false);
  const boost = useRef(0);
  const levelProp = useRef(level);
  useEffect(() => {
    boost.current = focus || value ? 1 : 0;
    levelProp.current = level;
  });
  const getLevel = useCallback((t: number) => {
    if (levelProp.current !== undefined) return levelProp.current;
    return 0.36 + 0.3 * simulated(t) + 0.1 * boost.current;
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSubmit?.(value);
    setValue("");
  };

  return (
    <form className={`lva-ask${className ? ` ${className}` : ""}`} style={{ width, ...style }} onSubmit={submit}>
      <style>{CSS}</style>
      <Glow getLevel={getLevel} seed={3} columns={7} reach={1.25} />
      <input
        className="lva-ask-input"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
      />
      <div className="lva-ask-bar">
        <button type="button" className="lva-round is-sm" aria-label="Anexar" onClick={onAttach}>
          <PlusIcon />
        </button>
        <span className="lva-gap" />
        <button type="button" className="lva-pill is-sm" onClick={onAgent}>
          {agent}
          <Chevron />
        </button>
        <button type="button" className="lva-round is-sm" aria-label="Falar" onClick={onMic}>
          <MicIcon size={14} />
        </button>
        <button type="button" className="lva-round is-sm" aria-label="Fechar" onClick={onClose}>
          <CrossIcon />
        </button>
      </div>
    </form>
  );
}
