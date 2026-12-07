"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { animate, useMotionValue, useReducedMotion, type AnimationPlaybackControlsWithThen } from "motion/react";

export type SlideCommitProps = {
  /** Instrução centralizada na pílula; some conforme a alça avança. */
  label?: ReactNode;
  /** Texto ao lado da marca de confirmado. */
  doneLabel?: ReactNode;
  /** Texto de erro, na cor de perigo, depois de uma promise rejeitada. */
  errorLabel?: ReactNode;
  /** Chamado quando a alça chega ao fim e é solta. Se devolver uma promise, mostra o spinner até ela resolver (sucesso) ou rejeitar (erro). */
  onConfirm?: () => void | Promise<unknown>;
  /** Chamado quando a pílula de concluído termina de abrir. */
  onDone?: () => void;
  /** Chamado com o motivo da rejeição. Sem ele, o erro é engolido. */
  onError?: (reason: unknown) => void;
  /** Cor do trilho (a pílula atrás da alça). */
  trackColor?: string;
  /** Cor da alça; a seta escolhe preto ou branco para ler bem sobre ela. */
  handleColor?: string;
  /** Preenchimento da pílula de concluído. */
  successColor?: string;
  /** Cor da alça e do texto depois de uma rejeição. */
  dangerColor?: string;
  /** Largura do trilho em px; o percurso escala junto. */
  width?: number;
  /** Altura do trilho em px; a alça é 8px menor. */
  height?: number;
  /** Raio dos cantos do trilho; a alça usa 4px a menos para ficarem concêntricos. */
  radius?: number;
  /** Rapidez do desdobramento e do retorno depois de soltar. */
  speed?: number;
  /** Energia que sobra quando a alça bate na parede ao voltar: 0 é seco, 0,38 usa todo o achatamento de 8%. */
  returnBounce?: number;
  /** Quanto o trilho afunda quando a pílula de concluído pousa. 0 remove. */
  landingDip?: number;
  /** Quanto tempo (ms) a pílula de concluído ou de erro fica antes de fechar. 0 mantém até remontar. */
  holdMs?: number;
  disabled?: boolean;
  /** Troca a seta da alça. */
  icon?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

type Phase = "idle" | "pending" | "done" | "error";
/** drag: alça segue o ponteiro/volta à parede · unfold: pílula de concluído abre · collapse: fecha de volta */
type Mode = "drag" | "unfold" | "collapse";

const PAD = 4;
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

// Contraste do conteúdo sobre uma cor de fundo: escuro sobre claro, branco sobre escuro.
function readableOn(color: string, fallback: string) {
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  let r: number, g: number, b: number;
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, "$&$&") : hex[1];
    [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else {
    const rgb = color.match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
    if (!rgb) return fallback;
    [r, g, b] = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  }
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.3 ? "#111111" : "#ffffff";
}

const CSS = `
.reluz-sc{position:relative;display:inline-block;vertical-align:middle;font-family:inherit}
.reluz-sc[data-disabled]{pointer-events:none;opacity:.55}
.reluz-sc-track{position:relative;width:100%;height:100%;border-radius:var(--sc-radius);background:var(--sc-track);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.reluz-sc[data-held] .reluz-sc-track{cursor:grabbing}
.reluz-sc[data-phase=pending] .reluz-sc-track,.reluz-sc[data-phase=done] .reluz-sc-track{cursor:default}
.reluz-sc-text{position:absolute;inset:0;display:grid;place-items:center;white-space:nowrap;pointer-events:none;font-weight:500;font-size:var(--sc-font);line-height:1;letter-spacing:-.006em}
.reluz-sc-text>span{grid-area:1/1;transition:opacity .2s ease,filter .2s ease}
.reluz-sc-hint{color:color-mix(in srgb,var(--sc-ink) 45%,transparent)}
.reluz-sc-fail{color:var(--sc-no);opacity:0;filter:blur(2px)}
.reluz-sc[data-phase=error] .reluz-sc-hint{opacity:0;filter:blur(2px)}
.reluz-sc[data-phase=error] .reluz-sc-fail{opacity:1;filter:none}
.reluz-sc-handle{position:absolute;top:var(--sc-pad);left:var(--sc-pad);width:calc(100% - var(--sc-pad)*2);height:calc(100% - var(--sc-pad)*2);background:var(--sc-ink);color:var(--sc-on-ink);transform-origin:0 50%;outline:none;transition:background-color .2s ease,color .2s ease}
.reluz-sc[data-phase=done] .reluz-sc-handle{background:var(--sc-ok);color:var(--sc-on-ok)}
.reluz-sc[data-phase=error] .reluz-sc-handle{background:var(--sc-no);color:var(--sc-on-no)}
.reluz-sc-handle:focus-visible{box-shadow:inset 0 0 0 2px var(--sc-track)}
.reluz-sc-layer{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;pointer-events:none;font-weight:600;font-size:var(--sc-font);line-height:1;letter-spacing:-.006em;transition:filter .2s ease}
.reluz-sc-layer>svg{display:block}
.reluz-sc-layer[data-k=arrow]{filter:none}
.reluz-sc[data-phase=pending] .reluz-sc-layer[data-k=arrow]{filter:blur(2px)}
.reluz-sc-layer[data-k=spin]{filter:blur(2px)}
.reluz-sc[data-phase=pending] .reluz-sc-layer[data-k=spin]{filter:none}
.reluz-sc-spin{animation:reluz-sc-spin 1s linear infinite;animation-play-state:paused}
.reluz-sc[data-phase=pending] .reluz-sc-spin{animation-play-state:running}
@keyframes reluz-sc-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){
.reluz-sc-spin{animation:reluz-sc-breathe 1.4s ease-in-out infinite;animation-play-state:paused}
@keyframes reluz-sc-breathe{0%,100%{opacity:1}50%{opacity:.4}}
}
.reluz-sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
`;

function Arrow() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14" />
      <path d="M13.5 6.5 19 12l-5.5 5.5" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="reluz-sc-spin" width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx={12} cy={12} r={9} stroke="currentColor" strokeWidth={2.4} strokeOpacity={0.25} />
      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

export function SlideCommit({
  label = "Deslize para pagar",
  doneLabel = "Pago",
  errorLabel = "Pagamento falhou",
  onConfirm,
  onDone,
  onError,
  trackColor = "#262626",
  handleColor = "#f5f5f5",
  successColor = "#22c55e",
  dangerColor = "#e5484d",
  width = 280,
  height = 56,
  radius = 28,
  speed = 50,
  returnBounce = 0.38,
  landingDip = 0.026,
  holdMs = 1500,
  disabled = false,
  icon,
  className,
  style,
}: SlideCommitProps) {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [held, setHeld] = useState(false);

  const travel = Math.max(1, width - PAD * 2 - (height - PAD * 2));
  const gripR = Math.max(0, radius - PAD);
  const font = Math.max(12, Math.min(18, Math.round(height * 0.25)));

  // valores animados: progresso da alça (0..1), achatamento, tremida, mergulho, opacidades
  const v = useMotionValue(0);
  const squash = useMotionValue(0);
  const shake = useMotionValue(0);
  const dip = useMotionValue(1);
  const spinOp = useMotionValue(0);
  const arrowIn = useMotionValue(1);

  const trackRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const phaseRef = useRef<Phase>("idle");
  const modeRef = useRef<Mode>("drag");
  const doneOn = useRef(false);
  const heldRef = useRef(false);
  const drag = useRef({ x: 0, v0: 0, k: 1, id: -1 });
  const anim = useRef<AnimationPlaybackControlsWithThen[]>([]);
  const timers = useRef<number[]>([]);
  const alive = useRef(true);
  const cfg = useRef({ travel, gripR, speed, returnBounce, landingDip, holdMs, reduced, onConfirm, onDone, onError });
  useEffect(() => {
    cfg.current = { travel, gripR, speed, returnBounce, landingDip, holdMs, reduced, onConfirm, onDone, onError };
  });

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  // escreve tudo no DOM a partir dos valores atuais (sem re-render a cada quadro)
  const paint = useCallback(() => {
    const { travel: tr, gripR: gr } = cfg.current;
    const handle = handleRef.current;
    const inner = innerRef.current;
    const trackEl = trackRef.current;
    if (!handle || !inner || !trackEl) return;
    const p = v.get();
    const mode = modeRef.current;
    const inset = mode === "unfold" ? 0 : Math.max(0, tr * (1 - p));
    const sq = squash.get();
    handle.style.clipPath = `inset(0px ${inset}px 0px 0px round ${gr}px)`;
    handle.style.transform = `scale(${1 - sq}, ${1 / (1 - sq)})`;
    handle.setAttribute("aria-valuenow", String(Math.round(clamp01(p) * 100)));

    // o conteúdo da alça fica na ponta que avança; na pílula de concluído, volta ao centro
    const shift = mode === "unfold" ? (tr / 2) * p : mode === "collapse" ? (tr * (p - 1)) / 2 : tr * p - tr / 2;
    inner.style.transform = `translateX(${shift}px)`;

    const fade = clamp01(1 - (p - 0.55) / 0.4);
    const arrow = mode === "unfold" ? fade * clamp01((p - 0.22) / 0.95) : mode === "collapse" ? arrowIn.get() : fade;
    const layers = inner.children as HTMLCollectionOf<HTMLElement>;
    layers[0].style.opacity = String(arrow);
    layers[1].style.opacity = String(spinOp.get());
    layers[2].style.opacity = doneOn.current ? "1" : "0";
    layers[2].style.transform = doneOn.current ? "none" : "scale(0.95)";

    if (hintRef.current) hintRef.current.style.opacity = String(mode === "collapse" ? 1 : clamp01(1 - p / 0.55));
    trackEl.style.transform = `translateX(${shake.get()}px) scale(${dip.get()})`;
  }, [v, squash, shake, dip, spinOp, arrowIn]);

  useEffect(() => {
    const stops = [v, squash, shake, dip, spinOp, arrowIn].map((m) => m.on("change", paint));
    paint();
    return () => stops.forEach((s) => s());
  }, [v, squash, shake, dip, spinOp, arrowIn, paint]);

  const stopAnims = useCallback(() => {
    anim.current.forEach((a) => a.stop());
    anim.current = [];
  }, []);
  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(() => alive.current && fn(), ms));
  }, []);
  const track = useCallback((a: AnimationPlaybackControlsWithThen) => {
    anim.current.push(a);
    return a;
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      anim.current.forEach((a) => a.stop());
      timers.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // alça de volta à parede: mola que ultrapassa o zero, bate e achata
  const returnToWall = useCallback(() => {
    const c = cfg.current;
    modeRef.current = "drag";
    if (c.reduced) {
      v.set(0);
      return;
    }
    if (v.get() <= 0.0005) {
      v.set(0);
      return;
    }
    const s = c.speed / 50;
    let last = v.get();
    let lastT = performance.now();
    let hit = false;
    track(
      animate(v, -0.35, {
        type: "spring",
        velocity: 0,
        stiffness: 420 * s * s,
        damping: 30 * s,
        mass: 1,
        onUpdate: (latest) => {
          const now = performance.now();
          const vel = (last - latest) / Math.max(0.001, (now - lastT) / 1000);
          last = latest;
          lastT = now;
          if (hit || latest > 0) return;
          hit = true;
          stopAnims();
          v.set(0);
          const amount = Math.min(0.16, c.returnBounce * 0.21) * Math.min(1, vel / 4);
          if (amount > 0.001) {
            animate(squash, amount, { duration: 0.025, ease: "easeOut" }).then(() => {
              if (!alive.current) return;
              // segura um instante e solta rápido, como um impacto de verdade
              track(animate(squash, 0, { duration: 0.095, delay: 0.045, ease: [0.42, 0, 0.58, 1] }));
            });
            track(animate(v, [0, c.returnBounce * 0.0145, 0], { duration: 0.16, ease: "easeInOut", delay: 0.17 }));
          }
        },
      }),
    );
  }, [v, squash, stopAnims, track]);

  const fadeSpinOut = useCallback(() => {
    if (cfg.current.reduced) spinOp.set(0);
    else track(animate(spinOp, 0, { duration: 0.125, ease: [0.3, 0, 0.7, 1] }));
  }, [spinOp, track]);

  // fecha de volta à alça: a pílula encolhe, a seta reaparece
  const startCollapse = useCallback(() => {
    const c = cfg.current;
    setPhase("idle");
    modeRef.current = "collapse";
    v.set(1);
    arrowIn.set(0);
    const end = () => {
      modeRef.current = "drag";
      doneOn.current = false;
      arrowIn.set(1);
      v.set(0);
      paint();
    };
    if (c.reduced) {
      end();
      return;
    }
    const w = (c.speed / 50) * 40;
    let arrowed = false;
    track(
      animate(v, 0, {
        type: "spring",
        velocity: 0,
        stiffness: w * w,
        damping: 2 * w,
        mass: 1,
        restDelta: 0.0005,
        restSpeed: 0.002,
        onUpdate: (p) => {
          if (!arrowed && p < 0.08) {
            arrowed = true;
            track(animate(arrowIn, 1, { duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }));
          }
          if (doneOn.current && p < 0.03) doneOn.current = false;
        },
        onComplete: () => alive.current && end(),
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // pílula de concluído: o conteúdo volta ao centro, o trilho afunda e depois volta
  const startDone = useCallback(() => {
    const c = cfg.current;
    stopAnims();
    clearTimers();
    setPhase("done");
    modeRef.current = "unfold";
    fadeSpinOut();
    const finish = () => {
      doneOn.current = true;
      v.set(0);
      dip.set(1);
      paint();
      cfg.current.onDone?.();
    };
    if (c.reduced) {
      finish();
    } else {
      const w = (c.speed / 50) * 36.5;
      let dipped = false;
      let shown = false;
      track(
        animate(v, 0, {
          type: "spring",
        velocity: 0,
          stiffness: w * w,
          damping: 2 * w,
          mass: 1,
          restDelta: 0.0005,
          restSpeed: 0.002,
          onUpdate: (p) => {
            if (!shown && p < 0.05) {
              shown = true;
              doneOn.current = true;
            }
            if (!dipped && p < 0.4 && c.landingDip > 0) {
              dipped = true;
              track(animate(dip, 1 - c.landingDip, { type: "spring",
        velocity: 0, stiffness: 1100, damping: 66 }));
            }
          },
          onComplete: () => {
            if (!alive.current) return;
            doneOn.current = true;
            track(animate(dip, 1, { type: "spring",
        velocity: 0, stiffness: 900, damping: 60 }));
            cfg.current.onDone?.();
          },
        }),
      );
    }
    if (c.holdMs > 0) later(startCollapse, c.holdMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startError = useCallback(
    (reason: unknown) => {
      const c = cfg.current;
      stopAnims();
      clearTimers();
      setPhase("error");
      modeRef.current = "drag";
      fadeSpinOut();
      try {
        c.onError?.(reason);
      } catch {
        /* o erro do chamador não derruba o componente */
      }
      if (c.reduced) {
        v.set(0);
      } else {
        // tremida em 4 trechos; no último pico a alça já volta batendo na parede e o trilho assenta com um leve excesso
        const a = track(animate(shake, [0, -5, 5, -3, 3], { duration: 0.29, ease: "easeOut" }));
        a.then(() => {
          if (!alive.current || phaseRef.current !== "error") return;
          track(animate(shake, 0, { type: "spring",
        velocity: 0, stiffness: 900, damping: 20 }));
          returnToWall();
        });
      }
      if (c.holdMs > 0) later(() => setPhase("idle"), c.holdMs);
    },
    [v, shake, stopAnims, clearTimers, setPhase, fadeSpinOut, later, returnToWall, track],
  );

  const commit = useCallback(() => {
    const c = cfg.current;
    v.set(1);
    let result: unknown;
    try {
      result = c.onConfirm?.();
    } catch (e) {
      startError(e);
      return;
    }
    if (result && typeof (result as PromiseLike<unknown>).then === "function") {
      setPhase("pending");
      if (c.reduced) spinOp.set(1);
      else track(animate(spinOp, 1, { duration: 0.21, ease: [0.15, 0.3, 0.45, 1] }));
      (result as PromiseLike<unknown>).then(
        () => alive.current && startDone(),
        (e) => alive.current && startError(e),
      );
    } else {
      startDone();
    }
  }, [v, spinOp, setPhase, startDone, startError, track]);

  const busy = () => phaseRef.current === "pending" || phaseRef.current === "done" || modeRef.current === "collapse";

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || busy() || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (phaseRef.current === "error") {
      clearTimers();
      stopAnims();
      shake.set(0);
      setPhase("idle");
    }
    stopAnims();
    squash.set(0);
    modeRef.current = "drag";
    const rect = trackRef.current?.getBoundingClientRect();
    const k = rect && width ? rect.width / width : 1;
    drag.current = { x: e.clientX, v0: Math.max(0, v.get()), k: k || 1, id: e.pointerId };
    heldRef.current = true;
    setHeld(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    handleRef.current?.focus({ preventScroll: true });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!heldRef.current || e.pointerId !== drag.current.id) return;
    const d = drag.current;
    v.set(clamp01(d.v0 + (e.clientX - d.x) / (travel * d.k)));
  };

  const release = (cancelled: boolean) => {
    if (!heldRef.current) return;
    heldRef.current = false;
    setHeld(false);
    if (!cancelled && v.get() >= 0.9999) commit();
    else returnToWall();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || busy() || heldRef.current) return;
    const step = (d: number) => {
      stopAnims();
      squash.set(0);
      modeRef.current = "drag";
      v.set(clamp01(v.get() + d));
    };
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        step(0.1);
        break;
      case "ArrowLeft":
      case "ArrowDown":
        step(-0.1);
        break;
      case "Home":
        step(-1);
        break;
      case "End":
        v.set(1);
        commit();
        break;
      case "Enter":
      case " ":
        if (v.get() >= 0.9999) commit();
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const onBlur = () => {
    if (!heldRef.current && phaseRef.current === "idle" && modeRef.current === "drag" && v.get() > 0) returnToWall();
  };

  const plainLabel = typeof label === "string" ? label : "Deslizar para confirmar";
  const cssVars = {
    width,
    height,
    "--sc-track": trackColor,
    "--sc-ink": handleColor,
    "--sc-ok": successColor,
    "--sc-no": dangerColor,
    "--sc-on-ink": readableOn(handleColor, "#111111"),
    "--sc-on-ok": readableOn(successColor, "#111111"),
    "--sc-on-no": readableOn(dangerColor, "#ffffff"),
    "--sc-radius": `${radius}px`,
    "--sc-pad": `${PAD}px`,
    "--sc-font": `${font}px`,
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`reluz-sc${className ? ` ${className}` : ""}`}
      data-phase={phase}
      data-held={held ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      style={cssVars}
    >
      <style href="reluz-slide-commit" precedence="reluz">
        {CSS}
      </style>
      <div
        ref={trackRef}
        className="reluz-sc-track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => release(false)}
        onPointerCancel={() => release(true)}
        onLostPointerCapture={() => release(true)}
      >
        <span className="reluz-sc-text" aria-hidden ref={hintRef}>
          <span className="reluz-sc-hint">{label}</span>
          <span className="reluz-sc-fail">{errorLabel}</span>
        </span>
        <div
          ref={handleRef}
          className="reluz-sc-handle"
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={plainLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          aria-disabled={disabled || undefined}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          style={{ clipPath: `inset(0px ${travel}px 0px 0px round ${gripR}px)` }}
        >
          <div ref={innerRef} style={{ position: "absolute", inset: 0, transform: `translateX(${-travel / 2}px)` }}>
            <span className="reluz-sc-layer" data-k="arrow" aria-hidden>
              {icon ?? <Arrow />}
            </span>
            <span className="reluz-sc-layer" data-k="spin" aria-hidden style={{ opacity: 0 }}>
              <Spinner />
            </span>
            <span className="reluz-sc-layer" data-k="done" aria-hidden style={{ opacity: 0, transform: "scale(0.95)" }}>
              <Check />
              {doneLabel}
            </span>
          </div>
          <span className="reluz-sr-only" aria-live="polite">
            {phase === "done" ? doneLabel : phase === "error" ? errorLabel : null}
          </span>
        </div>
      </div>
    </div>
  );
}
