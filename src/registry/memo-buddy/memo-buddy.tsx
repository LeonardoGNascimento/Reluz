"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

export type MemoBuddyProps = {
  /** Quem falou, na nota de voz. */
  speaker?: string;
  /** Duração da nota de voz. */
  duration?: string;
  /** Rótulo pequeno do card do memo. */
  label?: string;
  /** Texto do botão azul do card. */
  action?: string;
  /** Título do memo. */
  title?: string;
  /** Repete a sequência em loop. Com false, ela roda uma vez e fica no quadro final. */
  loop?: boolean;
  className?: string;
  style?: CSSProperties;
};

const W = 482;
const H = 500;
const LOOP_MS = 12500;

const BARS = [12, 20, 11, 27, 16, 31, 13, 23, 33, 17, 26, 11, 29, 18, 22, 12, 9];

const SPARKLE = "M12 1c.6 5.8 5.2 10.4 11 11-5.8.6-10.4 5.2-11 11-.6-5.8-5.2-10.4-11-11 5.8-.6 10.4-5.2 11-11Z";

/** Contorno do corpo: superelipse de expoente 2,45 (quadrado bem arredondado). */
function squircle(): string {
  const n = 2.45;
  const pts: string[] = [];
  for (let i = 0; i < 100; i++) {
    const a = (i / 100) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = 50 + 50 * Math.sign(c) * Math.abs(c) ** (2 / n);
    const y = 50 + 50 * Math.sign(s) * Math.abs(s) ** (2 / n);
    pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  return `polygon(${pts.join(",")})`;
}

const CSS = `
.lmb{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;color:#0e1328;font-family:inherit}
.lmb-halo{position:absolute;left:51px;top:58px;width:380px;height:381px;border-radius:50%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(closest-side,rgb(60 105 255/.42),rgb(50 90 255/.16) 45%,rgb(40 70 255/.04) 75%,rgb(40 70 255/0))}
.lmb-float{position:absolute;left:163px;top:173px;width:156px;height:151px;animation:lmb-float 5s ease-in-out infinite}
@keyframes lmb-float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-5px) rotate(-1.2deg)}}
.lmb-glow{position:absolute;inset:6px;background:#2f6bff;filter:blur(18px);opacity:.75;transform:translateY(6px);mix-blend-mode:screen}
.lmb-body{position:absolute;inset:0;border:0;padding:0;cursor:default;
  background:
    radial-gradient(70% 24% at 60% 0%,rgb(170 178 255/.85),rgb(160 170 255/.3) 45%,rgb(156 166 255/0) 80%),
    radial-gradient(16% 52% at 100% 52%,rgb(120 128 255/.4),rgb(120 128 255/0)),
    radial-gradient(28% 15% at 34% 21%,rgb(255 255 255/.6),rgb(255 255 255/0)),
    radial-gradient(30% 29% at 28% 40%,rgb(246 255 255/1) 0%,rgb(150 242 255/.92) 24%,rgb(80 205 255/0) 100%),
    radial-gradient(62% 64% at 27% 40%,rgb(52 195 255/.95) 0%,rgb(46 145 255/.62) 45%,rgb(40 100 255/0) 86%),
    radial-gradient(78% 78% at 90% 96%,#1422c2 0%,rgb(20 34 194/0) 72%),
    linear-gradient(155deg,#2e6dff 0%,#2348f5 45%,#1c34e2 100%)}
.lmb-rim{position:absolute;inset:0;border-radius:42%;pointer-events:none;mix-blend-mode:screen;
  box-shadow:inset 0 5px 7px -3px rgb(178 186 255/.85),inset -5px 0 9px -4px rgb(146 154 255/.6),inset 0 -4px 10px -6px rgb(100 120 255/.35)}
.lmb-body::after{content:"";position:absolute;inset:0;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.45' numOctaves='1' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 2.6 -1.45'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");background-size:140px;opacity:.32;mix-blend-mode:screen}
.lmb-eyes{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;will-change:transform}
.lmb-eye{position:absolute;top:45px;width:15px;height:24px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgb(255 255 255/.5);transition:transform .08s ease}
.lmb-spark{position:absolute;color:#4b6cf2;animation:lmb-tw 2.8s ease-in-out infinite}
@keyframes lmb-tw{0%,100%{transform:scale(.5);opacity:.35}50%{transform:scale(1);opacity:.9}}
.lmb-card{position:absolute;border-radius:13px;background:linear-gradient(180deg,#fcfcfe,#f5f6fa);
  box-shadow:inset 0 0 0 1px rgb(255 255 255/.9),0 0 0 1px rgb(20 30 80/.04),0 14px 28px -12px rgb(40 60 200/.28),0 3px 8px -4px rgb(20 30 90/.14);
  transition:opacity .6s ease,transform .8s cubic-bezier(.2,.9,.25,1),filter .6s ease}
.lmb-mono{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-weight:400;color:#7a7f92}
.lmb-bar{width:3px;border-radius:2px;background:linear-gradient(180deg,#2038f2,#2bc9ff 50%,#2038f2);animation:lmb-wave 1s ease-in-out infinite alternate}
@keyframes lmb-wave{from{transform:scaleY(.6)}to{transform:scaleY(1)}}
.lmb-wire{fill:none;stroke:#3b9df2;stroke-width:1.8;stroke-linecap:round;stroke-dasharray:0 4.2}
.lmb-row{display:flex;align-items:center;gap:6px;height:12px}
.lmb-row i{width:3.5px;height:3.5px;border-radius:50%;background:#2a45f0;flex:none}
.lmb-row b{height:5px;border-radius:3px;background:#e0e1e8;transform-origin:0 50%}
.lmb-caret{width:2px;height:12px;border-radius:1px;background:#1f2ae6;animation:lmb-caret 1s steps(1) infinite}
@keyframes lmb-caret{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.lmb *{animation:none!important}}
`;

type Look = { x: number; y: number };

export function MemoBuddy({
  speaker = "Você",
  duration = "2:34",
  label = "Memo do dia",
  action = "Nota",
  title = "Plano do offsite em Lisboa",
  loop = true,
  className,
  style,
}: MemoBuddyProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLDivElement>(null);
  const lookRef = useRef<Look>({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [off, setOff] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(true);
  const [reduced, setReduced] = useState(false);
  
  // etapa da sequência: 0 repouso, 1 nota de voz, 2 fio 1, 3 fio 2, 4 memo, 5 título, 6-8 linhas
  const [stepState, setStep] = useState(0);
  const [blink, setBlink] = useState(false);

  const step = reduced ? 8 : stepState;
  const clip = useMemo(() => squircle(), []);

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
      const w = el.clientWidth;
      const h = el.clientHeight;
      setScale(Math.min(1, w / W, h > 0 ? h / H : Infinity));
      setOff(Math.max(0, (w - W * Math.min(1, w / W, h > 0 ? h / H : Infinity)) / 2));
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  // roteiro
  useEffect(() => {
    if (!mounted || !inView) return;
    if (reduced) {
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    const play = () => {
      setStep(0);
      setBlink(false);
      lookRef.current = { x: 0, y: 0 };
      at(150, () => {
        setStep(1);
        lookRef.current = { x: -6, y: 0 };
      });
      at(950, () => setStep(2));
      at(1350, () => (lookRef.current = { x: -12, y: -6 }));
      at(3050, () => {
        setStep(3);
        lookRef.current = { x: 10, y: 2 };
      });
      at(3350, () => setStep(4));
      at(4050, () => setStep(5));
      at(4250, () => setBlink(true));
      at(4400, () => setBlink(false));
      at(4600, () => setStep(6));
      at(5000, () => setStep(7));
      at(5400, () => setStep(8));
      if (loop) {
        at(11600, () => {
          setStep(0);
          lookRef.current = { x: -6, y: 0 };
        });
        at(LOOP_MS, play);
      }
    };
    play();
    return () => timers.forEach(clearTimeout);
  }, [mounted, inView, reduced, loop]);

  // olhos: seguem o alvo com suavização exponencial
  useEffect(() => {
    if (!mounted || !inView) return;
    const cur = { x: reduced ? 10 : 0, y: reduced ? 2 : 0 };
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = 1 - Math.exp(-6 * dt);
      const t = reduced ? { x: 10, y: 2 } : lookRef.current;
      cur.x += (t.x - cur.x) * k;
      cur.y += (t.y - cur.y) * k;
      if (eyesRef.current) eyesRef.current.style.transform = `translate(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mounted, inView, reduced]);

  const voiceOn = step >= 1;
  const memoOn = step >= 4;
  const titleOn = step >= 5;

  const rowStyle = (on: boolean): CSSProperties => ({
    opacity: on ? 1 : 0,
    transition: on ? "opacity .35s ease" : "none",
  });
  const barStyle = (on: boolean, w: number, long?: boolean): CSSProperties => ({
    width: w,
    transform: on ? "scaleX(1)" : "scaleX(0)",
    transition: on ? `transform ${long ? "2800ms cubic-bezier(.3,.1,.3,1)" : ".55s cubic-bezier(.2,.9,.25,1)"}` : "none",
    ...(long ? { height: 6, background: "linear-gradient(90deg,#1f35f0,#2ac8f5)" } : null),
  });
  const wireStyle = (on: boolean, ms: number): CSSProperties => ({
    clipPath: on ? "inset(0 0 0%)" : "inset(0 0 100%)",
    transition: on ? `clip-path ${ms}ms` : "none",
  });

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        position: "relative",
        height: "100%",
        maxHeight: H,
        maxWidth: "100%",
        aspectRatio: `${W} / ${H}`,
        ...style,
      }}
      role="img"
      aria-label={`${speaker} gravou uma nota de voz de ${duration}; o mascote a transcreve em um memo: ${title}`}
    >
      <style>{CSS}</style>
      <div className="lmb" style={{ left: off, transform: `scale(${scale})`, opacity: mounted ? 1 : 0, transition: "opacity .6s" }} aria-hidden="true">
        <div className="lmb-halo" />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
          <path d="M141 158C143 177 151 192 167 204" className="lmb-wire" style={wireStyle(step >= 2, 700)} />
          <path d="M300 304C312 312 318 322 320 336" className="lmb-wire" style={wireStyle(step >= 3, 500)} />
        </svg>
        {[
          [10, 336, 184, 0],
          [5, 354.5, 214.5, 0.8],
          [5, 146.5, 301.5, 1.5],
        ].map(([s, l, t, d], i) => (
          <svg key={i} className="lmb-spark" width={s} height={s} viewBox="0 0 24 24" style={{ left: l, top: t, animationDelay: `${d}s` }}>
            <path d={SPARKLE} fill="currentColor" />
          </svg>
        ))}
        <div className="lmb-float">
          <div style={{ position: "absolute", inset: 0 }}>
            <div className="lmb-glow" style={{ clipPath: clip }} />
            <div className="lmb-body" style={{ clipPath: clip }}>
              <span className="lmb-rim" />
            </div>
            <div className="lmb-eyes" ref={eyesRef}>
              <span className="lmb-eye" style={{ left: 65, transform: blink ? "scaleY(.1)" : "none" }} />
              <span className="lmb-eye" style={{ left: 95, transform: blink ? "scaleY(.1)" : "none" }} />
            </div>
          </div>
        </div>

        <div
          className="lmb-card"
          style={{
            left: 61,
            top: 71,
            width: 117,
            height: 84,
            padding: "12px 0 0 13px",
            opacity: voiceOn ? 1 : 0,
            transform: voiceOn ? "rotate(3deg)" : "rotate(3deg) translateY(8px) scale(.94)",
            filter: voiceOn ? "none" : "blur(3px)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span style={{ width: 20, height: 20, borderRadius: "50%", background: "linear-gradient(160deg,#2a5bff,#1a28e4)", display: "grid", placeItems: "center", flex: "0 0 auto" }}>
              <svg width="8" height="10" viewBox="0 0 9 11">
                <rect x="2.5" y="0" width="4" height="7" rx="2" fill="#fff" />
                <path d="M1 5.2a3.5 3.5 0 0 0 7 0M4.5 8.8V10.5" stroke="#fff" strokeWidth="1.1" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            <span className="lmb-mono" style={{ fontSize: 10, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>
              {speaker} · {duration}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 1.5, height: 34, marginTop: 4, marginLeft: 3 }}>
            {BARS.map((h, i) => (
              <span
                key={i}
                className="lmb-bar"
                style={{
                  height: h,
                  animationDelay: `-${(173 * i) % 1000}ms`,
                  animationDuration: `${620 + 5 * Math.floor(i / 5) + 97 * (i % 5)}ms`,
                }}
              />
            ))}
          </div>
        </div>

        <div
          className="lmb-card"
          style={{
            left: 214,
            top: 302,
            width: 204,
            height: 112,
            borderRadius: 17,
            padding: "16px 16px 0 18px",
            zIndex: 3,
            opacity: memoOn ? 1 : 0,
            transform: memoOn ? "rotate(5.5deg)" : "rotate(5.5deg) translateY(18px) scale(.95)",
            filter: memoOn ? "none" : "blur(6px)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span className="lmb-mono" style={{ fontSize: 9.5, letterSpacing: "0.07em", textTransform: "uppercase", opacity: titleOn ? 1 : 0.6, transition: "opacity .4s" }}>
              {label}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 21, padding: "0 9px 0 8px", borderRadius: 999, background: "linear-gradient(#2a3cff,#1a26e6)", color: "#fff", fontSize: 11, fontWeight: 500, lineHeight: 1, boxShadow: "0 3px 8px -3px rgb(31 51 242/.6)" }}>
              <svg width="8" height="8" viewBox="0 0 24 24">
                <path d={SPARKLE} fill="currentColor" />
              </svg>
              {action}
            </span>
          </div>
          <p
            style={{
              margin: "9px 0 7px",
              fontSize: 13.5,
              fontWeight: 700,
              lineHeight: 1.2,
              letterSpacing: "-0.02em",
              color: "#0e1328",
              whiteSpace: "nowrap",
              opacity: titleOn ? 1 : 0,
              transform: titleOn ? "none" : "translateY(4px)",
              transition: titleOn ? "opacity .5s, transform .6s cubic-bezier(.2,.9,.25,1)" : "none",
            }}
          >
            {title}
          </p>
          <div style={{ display: "grid" }}>
            <div className="lmb-row" style={rowStyle(step >= 6)}>
              <i />
              <b style={barStyle(step >= 6, 148)} />
            </div>
            <div className="lmb-row" style={rowStyle(step >= 7)}>
              <i />
              <b style={barStyle(step >= 7, 127)} />
            </div>
            <div className="lmb-row" style={rowStyle(step >= 8)}>
              <i />
              <b style={barStyle(step >= 8, 81, true)} />
              <span className="lmb-caret" style={{ marginLeft: 4 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
