"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type ElectroWaveProps = {
  /** A palavra no meio da pílula; cada letra acende quando a carga passa. */
  label?: string;
  /** Cor dos pulsos nos fios e do clarão nos contatos. */
  color?: string;
  /** Velocidade da corrente. 0 congela os pulsos. */
  speed?: number;
  /** Chamado no clique da pílula, que também dispara todos os fios na hora. */
  onClick?: () => void;
  className?: string;
  style?: CSSProperties;
};

/* Geometria em um quadro de 960 x 540. Cada fio sai de um canto ou de uma borda e entra num dos
   quatro contatos da pílula (445/515 x 240/300). Os três primeiros de cada lado são os fios longos. */
const WIRES = [
  { d: "M0 0A73 73 0 0 0 73 73H278A167 167 0 0 1 445 240", len: 652.044, pad: 0, delay: 0 },
  { d: "M0 165H370A75 75 0 0 1 445 240", len: 557.826, pad: 0, delay: 0.52 },
  { d: "M0 375H370A75 75 0 0 0 445 300", len: 557.826, pad: 1, delay: 0.6 },
  { d: "M0 540A73 73 0 0 1 73 467H278A167 167 0 0 0 445 300", len: 652.044, pad: 1, delay: 0.15 },
  { d: "M960 0A73 73 0 0 1 887 73H682A167 167 0 0 0 515 240", len: 652.044, pad: 2, delay: 0.23 },
  { d: "M960 165H590A75 75 0 0 0 515 240", len: 557.826, pad: 2, delay: 0.64 },
  { d: "M960 375H590A75 75 0 0 1 515 300", len: 557.826, pad: 3, delay: 0.48 },
  { d: "M960 540A73 73 0 0 0 887 467H682A167 167 0 0 1 515 300", len: 652.044, pad: 3, delay: 0.15 },
] as const;

const PADS = [
  { left: "29.1667%", top: "0%" },
  { left: "29.1667%", top: "100%" },
  { left: "70.8333%", top: "0%" },
  { left: "70.8333%", top: "100%" },
] as const;

const DASH = 70; // comprimento do pulso
const TRAVEL = 1.75; // segundos (relógio da corrente) que um pulso leva no fio
const CYCLE = 2.5; // intervalo entre ondas
const REACT_AT = 1.92; // momento da onda em que a carga contorna a pílula
const PAD_FADE = 0.45;

const CSS = `
.reluz-ew{--ew-wire:light-dark(rgb(0 0 0/.16),rgb(255 255 255/.21));--ew-dim:light-dark(#7a7a7a,#969696);--ew-on:light-dark(#000,#fff);--ew-pad:light-dark(#c9c9c9,#3a3a3a);
  position:relative;width:min(100%,960px);aspect-ratio:960/540;overflow:hidden}
.reluz-ew > svg{position:absolute;inset:0;width:100%;height:100%}
.reluz-ew .ew-wire{fill:none;stroke:var(--ew-wire);stroke-width:1.1}
.reluz-ew .ew-pulse{fill:none;stroke:var(--ew-c);stroke-width:1.7;stroke-linecap:round;opacity:0}
.reluz-ew .ew-pill{position:absolute;left:41.25%;top:44.4444%;width:17.5%;height:11.1111%;padding:0;border:0;border-radius:999px;cursor:pointer;
  display:grid;place-items:center;container-type:size;color:var(--ew-dim);font:inherit;
  background:linear-gradient(180deg,light-dark(#f0f0f0,#1f1f1f),light-dark(#e6e6e6,#191919));
  box-shadow:inset 0 1px 0 light-dark(#fff,rgb(255 255 255/.05)),0 0 0 1px light-dark(rgb(0 0 0/.06),rgb(255 255 255/.05)),0 10px 30px -10px light-dark(rgb(0 0 0/.15),rgb(0 0 0/.9));
  transition:transform .4s cubic-bezier(.2,.9,.25,1);animation:ew-in .8s ease backwards;-webkit-tap-highlight-color:transparent}
.reluz-ew .ew-pill:hover{transform:scale(1.03)}
.reluz-ew .ew-pill:active{transform:scale(.97)}
.reluz-ew .ew-pill:focus-visible{outline:1.5px solid var(--ew-c);outline-offset:4px}
.reluz-ew .ew-word{display:flex;font-weight:600;font-size:clamp(9px,30cqh,19px);letter-spacing:-.01em;white-space:pre;line-height:1}
.reluz-ew .ew-word span{display:inline-block}
.reluz-ew .ew-trace{fill:none;stroke:var(--ew-on);stroke-width:1.4;stroke-linecap:round;stroke-dasharray:.3 1.4;stroke-dashoffset:.3;opacity:0;vector-effect:non-scaling-stroke}
.reluz-ew .ew-pad{position:absolute;width:7.1429%;height:6.6667%;border-radius:2px;background:var(--ew-pad);transform:translate(-50%,-50%)}
@keyframes ew-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.reluz-ew .ew-pill{animation:none;transition:none}}
`;

export function ElectroWave({
  label = "electro wave",
  color = "#2b8cff",
  speed = 1,
  onClick,
  className,
  style,
}: ElectroWaveProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const pulseRefs = useRef<(SVGPathElement | null)[]>([]);
  const padRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const traceRefs = useRef<(SVGPathElement | null)[]>([]);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const speedRef = useRef(speed);
  const hoverRef = useRef(false);
  const burstRef = useRef<() => void>(() => {});
  const [drawn, setDrawn] = useState(false);
  const letters = Array.from(label);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lens = WIRES.map((w, i) => pulseRefs.current[i]?.getTotalLength() || w.len);
    const energy = [0, 0, 0, 0];
    const arrived = new Array(WIRES.length).fill(false);
    let cyc = -0.7; // espera os fios se desenharem
    let reacted = false;
    let rate = 1;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    const anims: Animation[] = [];

    const react = () => {
      for (const a of anims.splice(0)) a.cancel();
      const n = letters.length;
      traceRefs.current.forEach((t) => {
        if (!t || !t.animate) return;
        anims.push(
          t.animate(
            [
              { strokeDashoffset: 0.3, opacity: 1 },
              { strokeDashoffset: -1, opacity: 1, offset: 0.85 },
              { strokeDashoffset: -1, opacity: 0 },
            ],
            { duration: 520, easing: "cubic-bezier(.3,.1,.3,1)", fill: "none" },
          ),
        );
      });
      letterRefs.current.forEach((l, i) => {
        if (!l || !l.animate) return;
        const edge = Math.min(i, n - 1 - i);
        const opts = { duration: 760, delay: 140 + edge * 42, easing: "cubic-bezier(.3,.6,.3,1)", fill: "backwards" as const };
        anims.push(
          l.animate(
            [
              { transform: "translateY(0)", color: "var(--ew-dim)" },
              { transform: "translateY(-0.3em)", color: "var(--ew-on)", offset: 0.3 },
              { transform: "translateY(0.12em)", color: "var(--ew-on)", offset: 0.55 },
              { transform: "translateY(0)", color: "var(--ew-dim)" },
            ],
            opts,
          ),
        );
      });
    };

    const restart = () => {
      cyc = 0;
      reacted = false;
      arrived.fill(false);
    };
    burstRef.current = () => {
      if (reduce) return;
      restart();
    };

    const paint = (dt: number) => {
      WIRES.forEach((w, i) => {
        const el = pulseRefs.current[i];
        if (!el) return;
        const u = (cyc - w.delay) / TRAVEL;
        if (u <= 0 || u >= 1) {
          if (el.style.opacity !== "0") el.style.opacity = "0";
          return;
        }
        const p = Math.pow(u, 2.5);
        const op = Math.min(1, u / 0.17) * (u < 0.85 ? 1 : Math.max(0, (0.96 - u) / 0.11));
        el.style.strokeDasharray = `${DASH}, ${lens[i]}`;
        el.style.strokeDashoffset = String(DASH - p * (lens[i] + DASH));
        el.style.opacity = String(op);
        if (u > 0.93 && !arrived[i]) {
          arrived[i] = true;
          energy[w.pad] = 1;
        }
      });
      for (let k = 0; k < 4; k++) {
        const pad = padRefs.current[k];
        if (!pad) continue;
        energy[k] = Math.max(0, energy[k] - dt / PAD_FADE);
        const e = Math.pow(energy[k], 1.8);
        if (e > 0) {
          pad.style.background = `color-mix(in srgb, var(--ew-c) ${(e * 100).toFixed(1)}%, var(--ew-pad))`;
          pad.style.boxShadow = `0 0 ${(10 * e).toFixed(2)}px color-mix(in srgb, var(--ew-c) ${(e * 100).toFixed(1)}%, transparent)`;
        } else if (pad.style.boxShadow) {
          pad.style.background = "";
          pad.style.boxShadow = "";
        }
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const target = (hoverRef.current ? 2.1 : 1) * speedRef.current;
      rate += (target - rate) * Math.min(1, dt * 7);
      cyc += dt * rate;
      if (!reacted && cyc >= REACT_AT) {
        reacted = true;
        react();
      }
      if (cyc >= CYCLE) restart();
      paint(dt);
    };

    if (!reduce) {
      raf = requestAnimationFrame((t) => {
        last = t;
        tick(t);
      });
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = performance.now();
    });
    io.observe(root);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      for (const a of anims) a.cancel();
      burstRef.current = () => {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);

  const filter = `ew-glow-${uid}`;
  const rootStyle = { "--ew-c": color, ...style } as CSSProperties;

  return (
    <div ref={rootRef} className={["reluz-ew", className].filter(Boolean).join(" ")} style={rootStyle}>
      <style>{CSS}</style>
      <svg viewBox="0 0 960 540" aria-hidden="true">
        <defs>
          <filter id={filter} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {WIRES.map((w, i) => (
          <path
            key={i}
            d={w.d}
            className="ew-wire"
            pathLength={1}
            style={{
              strokeDasharray: 1,
              strokeDashoffset: drawn ? 0 : 1,
              transition: `stroke-dashoffset 1.2s cubic-bezier(.2,.9,.25,1) ${(i % 4) * 0.06}s`,
            }}
          />
        ))}
        <g filter={`url(#${filter})`}>
          {WIRES.map((w, i) => (
            <path
              key={i}
              ref={(el) => {
                pulseRefs.current[i] = el;
              }}
              d={w.d}
              className="ew-pulse"
              style={{ strokeDasharray: `${DASH}, ${w.len}` }}
            />
          ))}
        </g>
      </svg>
      <button
        type="button"
        className="ew-pill"
        aria-label={label}
        onPointerEnter={() => (hoverRef.current = true)}
        onPointerLeave={() => (hoverRef.current = false)}
        onClick={() => {
          burstRef.current();
          onClick?.();
        }}
      >
        <svg viewBox="0 0 168 60" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
          <path ref={(el) => { traceRefs.current[0] = el; }} d="M49 0H30A30 30 0 0 0 30 60H49" className="ew-trace" pathLength={1} />
          <path ref={(el) => { traceRefs.current[1] = el; }} d="M119 0H138A30 30 0 0 1 138 60H119" className="ew-trace" pathLength={1} />
        </svg>
        <span className="ew-word" aria-hidden="true">
          {letters.map((c, i) => (
            <span
              key={i}
              ref={(el) => {
                letterRefs.current[i] = el;
              }}
            >
              {c}
            </span>
          ))}
        </span>
        {PADS.map((p, i) => (
          <span
            key={i}
            className="ew-pad"
            style={p}
            ref={(el) => {
              padRefs.current[i] = el;
            }}
          />
        ))}
      </button>
    </div>
  );
}
