"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type AlertIslandProps = {
  /** A mensagem do alerta, quando a ilha abre. */
  alert?: string;
  /** A ação sugerida. */
  action?: string;
  /** O detalhe da ação, em cinza ao lado dela. */
  actionHint?: string;
  /** O resumo do que foi feito (vem depois do número). */
  summary?: string;
  /** O número no selo verde. */
  count?: number;
  /** A frase final, com os ícones dos apps. */
  done?: string;
  /** Ícones (20px) mostrados antes da frase final. Sem valor, usa três ícones próprios. */
  apps?: ReactNode[];
  /** Mostra o topo do celular em volta da ilha. */
  frame?: boolean;
  /** Repete a sequência sem parar. Desligado, ela termina na frase final. */
  loop?: boolean;
  /** Prende a ilha ao topo da janela (uso real). Desligado, ela fica onde o componente está (palco). */
  fixed?: boolean;
  className?: string;
  style?: CSSProperties;
};

// ---------------------------------------------------------------------------------------------
// Geometria (palco de 360 x 124) e molas
// ---------------------------------------------------------------------------------------------

type Rect = [number, number, number, number];
type Pose = { shell: Rect; blob: Rect; av: Rect };

const POSES: Record<"big" | "split" | "pill" | "open", Pose> = {
  // cápsula cheia, de onde a gota se solta
  big: { shell: [63, 24.5, 234, 75], blob: [67, 27.5, 70, 69], av: [72, 32.5, 60, 59] },
  // a gota separada do resto da pílula
  split: { shell: [132, 36.5, 165, 51], blob: [46, 36.5, 71, 51], av: [51, 41.5, 61, 41] },
  // pílula recolhida, com a ponta vira avatar
  pill: { shell: [61, 43, 238, 38], blob: [65, 46, 49.4, 32], av: [64, 46, 49, 32] },
  // ilha aberta com a mensagem
  open: { shell: [20, 27, 320, 70], blob: [24, 30, 70, 64], av: [35, 41.5, 41, 41] },
};

const POSE_START_BLOB: Rect = [67, 31.75, 60.5, 60.5];

// índices do vetor de estado: 0-3 casca, 4-7 gota do gooey, 8-11 avatar, 12 progresso do avatar
const N = 13;
const K_RECT = 390;
const C_RECT = 29.5;
const K_POP = 300;
const C_POP = 34;

// Posição e raio das 5 bolinhas do avatar em função da largura e altura (ajuste linear, em px).
// Cada linha: [constante, por largura, por altura]; ordem cx0 cy0 r0 cx1 cy1 r1 ... cx4 cy4 r4.
const DOTS: number[][] = [
  [-0.2129, -0.1497, -0.066], [-0.1792, -0.1043, 0.0374], [0.0977, 0.1239, -0.0059],
  [0.2006, 0.1323, -0.1165], [-0.0064, -0.1064, 0.1666], [-0.0065, 0.0171, 0.0333],
  [0.3136, 0.2902, -0.0563], [-0.188, -0.1056, 0.0093], [0.036, 0.087, 0.0126],
  [0.0249, -0.0084, -0.0822], [0.0992, 0.1058, 0.0121], [0.1144, 0.0342, 0.034],
  [0.3303, 0.2172, -0.0629], [-0.1296, -0.0165, 0.139], [0.1144, 0.0342, 0.034],
];

const CYCLE = 13996;

type Phase = "none" | "alert" | "action" | "summary" | "done";
type Edge = "none" | "alert" | "work" | "ok";
type Side = { warn: boolean; go: boolean; next: boolean; ring: "off" | "spin" | "check" | "ok"; pen: boolean; ok: boolean };
type View = { phase: Phase; edge: Edge; open: boolean; side: Side };

const SIDE_OFF: Side = { warn: false, go: false, next: false, ring: "off", pen: false, ok: false };
const VIEW_IDLE: View = { phase: "none", edge: "none", open: false, side: SIDE_OFF };

// ---------------------------------------------------------------------------------------------
// Ícones próprios (marcas fictícias)
// ---------------------------------------------------------------------------------------------

function SparkIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" style={{ width: 12, height: 12 }}>
      <path d="M8 1.5c.5 3.6 1.4 4.9 6.5 6.5-5.1 1.6-6 2.9-6.5 6.5C7.5 10.900 6.600 9.600 1.500 8 6.600 6.400 7.500 5.100 8 1.500Z" fill="#0b0b0c" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="#e5484d" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ width: 12, height: 12 }}>
      <rect x="2" y="3.5" width="12" height="9" rx="2" />
      <path d="m2.800 5 5.200 4 5.200-4" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="#2f6df6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ width: 12, height: 12 }}>
      <rect x="2.200" y="3" width="11.600" height="10.500" rx="2" />
      <path d="M2.500 6.500h11M5.500 1.800v2.400M10.500 1.800v2.400" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="#14a37f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ width: 12, height: 12 }}>
      <path d="M3 3.500h10a1 1 0 0 1 1 1V10a1 1 0 0 1-1 1H8.500L5.500 13.500V11H3a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

const DEFAULT_APPS: ReactNode[] = [<MailIcon key="m" />, <CalendarIcon key="c" />, <ChatIcon key="t" />];

// ---------------------------------------------------------------------------------------------
// Estilos
// ---------------------------------------------------------------------------------------------

const CSS = `
.lai-root{position:relative;display:grid;place-items:center;flex:none;width:420px;height:180px;font-family:inherit;-webkit-tap-highlight-color:transparent}
.lai-root.is-fixed{transform-origin:50% 0;position:fixed;top:0;left:50%;translate:-50% 0;z-index:60;pointer-events:none}
.lai-root.is-fixed .lai-stage{pointer-events:auto}
.lai-frame{position:absolute;inset:10px 0 0;border-radius:54px 54px 0 0;background:light-dark(linear-gradient(#f4f4f4,#e7e7e7 70%,transparent),linear-gradient(#1b1b1d,#121214 70%,transparent));box-shadow:inset 0 1.5px 0 light-dark(#fff,rgb(255 255 255/.08)),0 -1px 0 light-dark(rgb(0 0 0/.06),rgb(255 255 255/.04));-webkit-mask:linear-gradient(#000 55%,transparent);mask:linear-gradient(#000 55%,transparent);pointer-events:none}
.lai-stage{position:relative;width:360px;height:124px;cursor:pointer;transform-origin:50% 50%}
.lai-goo,.lai-goo>div{position:absolute}
.lai-goo{inset:0}
.lai-goo>div,.lai-shell{border-radius:999px;background:#0b0b0c}
.lai-shell{position:absolute;color:#fff;overflow:hidden;box-shadow:0 0 0 1px light-dark(transparent,rgb(255 255 255/.09));transition:box-shadow .45s ease}
.lai-shell::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1.5px var(--edge,transparent);transition:box-shadow .4s ease}
.lai-shell.is-alert{--edge:#ff2b2b;box-shadow:0 0 0 1px rgb(255 43 43/.35),0 0 14px 2px rgb(255 43 43/.38);animation:lai-pulse 1.5s ease-in-out infinite}
.lai-shell.is-work{--edge:#7070ff;box-shadow:0 0 0 1px rgb(112 112 255/.35),0 0 16px 3px rgb(112 112 255/.42)}
.lai-shell.is-ok{--edge:#19c259}
@keyframes lai-pulse{50%{box-shadow:0 0 0 1px rgb(255 43 43/.25),0 0 20px 5px rgb(255 43 43/.22)}}
.lai-avatar{position:absolute;z-index:2;border-radius:999px;background:radial-gradient(120% 90% at 30% 20%,#ff4a3c,#f31717 55%,#de0f0f);pointer-events:none;will-change:left,top,width,height,transform}
.lai-avatar svg{position:absolute;inset:0;width:100%;height:100%;fill:#fff}
.lai-body{position:absolute;inset:0;z-index:3;display:flex;align-items:center;padding:22px 0 0 50px;font-size:13px;letter-spacing:-.01em;white-space:nowrap}
.lai-badges{display:flex;align-items:center;margin-left:-10px;margin-right:6px}
.lai-badge{display:grid;place-items:center;width:20px;height:20px;margin-right:-1px;border-radius:50%;font-style:normal;font-size:11.5px;font-weight:700;line-height:1;animation:lai-pop .5s cubic-bezier(.34,1.56,.64,1) var(--d,0ms) both}
.lai-badge svg{width:14px;height:14px}
.lai-badge.is-warn{background:#4b1616;color:#ff3030;box-shadow:0 0 0 2px #0b0b0c}
.lai-badge.is-lime{background:#d4ec28;box-shadow:0 0 0 2px #0b0b0c}
.lai-badge.is-green{background:#19c259;color:#fff;box-shadow:0 0 0 2px #0b0b0c}
.lai-badge.is-app{margin-left:2px;background:#fff;box-shadow:0 0 0 2px #0b0b0c}
.lai-text{display:flex;gap:.28em;align-items:baseline}
.lai-word{display:inline-block;animation:lai-in .55s cubic-bezier(.22,1,.36,1) var(--d,0ms) both}
.lai-word.is-muted{color:rgb(255 255 255/.5);font-size:11px}
@keyframes lai-in{from{opacity:0;filter:blur(6px);translate:-4px 0}}
@keyframes lai-pop{from{opacity:0;scale:.3}}
.lai-side{position:absolute;z-index:3;right:3px;top:50%;translate:0 -50%;display:flex;align-items:center;gap:3px;height:0}
.lai-side>span{display:grid;place-items:center;flex:none;border-radius:50%;opacity:0;scale:.4;width:0;transition:opacity .3s ease,scale .45s cubic-bezier(.34,1.56,.64,1),width .45s cubic-bezier(.22,1,.36,1)}
.lai-side>span.is-on,.lai-side>.lai-ring.is-spin,.lai-side>.lai-ring.is-check{opacity:1;scale:1}
.lai-side svg{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.lai-warn{height:32px;background:#4b1616;color:#ff2b2b;font-size:19px;font-weight:800}
.lai-warn.is-on{width:32px}
.lai-go{height:30px;color:#ff2b2b}
.lai-go.is-on{width:30px;margin-right:14px}
.lai-go svg{width:20px;height:20px;stroke-width:2.4}
.lai-next{height:38px;background:#ff2222;color:#fff}
.lai-next.is-on{width:38px;margin-right:13px}
.lai-next svg{width:18px;height:18px;stroke-width:2.6}
.lai-ring{height:30px;color:#7070ff}
.lai-ring.is-spin,.lai-ring.is-check{width:30px}
.lai-ring svg{width:30px;height:30px;overflow:visible}
.lai-arc{stroke-width:2.2;stroke-dasharray:82;stroke-dashoffset:66;transform-origin:16px 16px}
.lai-ring.is-spin .lai-arc{animation:lai-spin 1.35s linear infinite}
.lai-ring.is-check .lai-arc{stroke-dashoffset:0;transition:stroke-dashoffset .35s ease}
.lai-ring.is-ok{color:#19c259;transition:color .5s ease}
.lai-tick{stroke-width:2.2;stroke-dasharray:16;stroke-dashoffset:16}
.lai-ring.is-check .lai-tick{stroke-dashoffset:0;transition:stroke-dashoffset .4s ease .25s}
@keyframes lai-spin{0%{rotate:0deg;stroke-dashoffset:76}50%{stroke-dashoffset:30}100%{rotate:540deg;stroke-dashoffset:76}}
.lai-pen{height:30px;background:#1b1b52;color:#7474ff}
.lai-pen.is-on{width:30px}
.lai-pen svg{width:15px;height:15px;fill:currentColor;stroke:none}
.lai-ok{height:41px;background:#19c259;color:#fff}
.lai-ok.is-on{width:41px;margin-right:12px}
.lai-ok svg{width:20px;height:20px;stroke-width:2.6}
@media (prefers-reduced-motion:reduce){.lai-shell.is-alert,.lai-ring.is-spin .lai-arc{animation:none}.lai-badge,.lai-word{animation:none}.lai-side>span,.lai-shell,.lai-shell::after{transition:none}}
`;

// ---------------------------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------------------------

export function AlertIsland({
  alert = "Negócio em risco!",
  action = "Responder",
  actionHint = "Rascunho pronto",
  summary = "ações concluídas",
  count = 4,
  done = "Tudo pronto!",
  apps,
  frame = true,
  loop = true,
  fixed = false,
  className,
  style,
}: AlertIslandProps) {
  const gooId = `lai-goo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const rootRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const blob1Ref = useRef<HTMLDivElement>(null);
  const blob2Ref = useRef<HTMLDivElement>(null);
  const avRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const [view, setView] = useState<View>(VIEW_IDLE);
  const [run, setRun] = useState(0);

  const iconList = apps ?? DEFAULT_APPS;

  // Encolhe a ilha quando o espaço disponível (palco ou janela) é menor que ela.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const parent = root.parentElement;
    const fit = () => {
      let avail = window.innerWidth - 16;
      if (!fixed && parent) {
        const cs = getComputedStyle(parent);
        avail = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      }
      root.style.scale = String(Math.max(0.3, Math.min(1, avail / 350)));
      // a caixa de 420px não pode alargar o contêiner: tira a sobra das margens (fica centrada)
      root.style.marginInline = !fixed && avail < 420 ? `${-(420 - Math.max(0, avail)) / 2}px` : "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (parent && !fixed) ro.observe(parent);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [fixed]);

  // Simulação das molas + roteiro da sequência.
  useEffect(() => {
    const shell = shellRef.current;
    const b1 = blob1Ref.current;
    const b2 = blob2Ref.current;
    const av = avRef.current;
    const svg = svgRef.current;
    if (!shell || !b1 || !b2 || !av || !svg) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const x = new Float64Array(N);
    const v = new Float64Array(N);
    const to = new Float64Array(N);

    const put = (arr: Float64Array, base: number, r: Rect) => {
      for (let i = 0; i < 4; i++) arr[base + i] = r[i];
    };
    const target = (p: Pose, avVisible?: boolean) => {
      put(to, 0, p.shell);
      put(to, 4, p.blob);
      put(to, 8, p.av);
      if (avVisible !== undefined) to[12] = avVisible ? 1 : 0;
    };

    const draw = () => {
      shell.style.left = `${x[0]}px`;
      shell.style.top = `${x[1]}px`;
      shell.style.width = `${Math.max(0, x[2])}px`;
      shell.style.height = `${Math.max(0, x[3])}px`;
      b1.style.left = `${x[0] + 1}px`;
      b1.style.top = `${x[1] + 1}px`;
      b1.style.width = `${Math.max(0, x[2] - 2)}px`;
      b1.style.height = `${Math.max(0, x[3] - 2)}px`;
      b2.style.left = `${x[4]}px`;
      b2.style.top = `${x[5]}px`;
      b2.style.width = `${Math.max(0, x[6])}px`;
      b2.style.height = `${Math.max(0, x[7])}px`;
      const w = Math.max(1, x[10]);
      const h = Math.max(1, x[11]);
      const p = Math.max(0, Math.min(1.2, x[12]));
      av.style.left = `${x[8]}px`;
      av.style.top = `${x[9]}px`;
      av.style.width = `${w}px`;
      av.style.height = `${h}px`;
      av.style.scale = String(0.4 + 0.6 * p);
      av.style.opacity = String(Math.min(1, p * 1.4));
      av.style.filter = p >= 1 ? "none" : `blur(${5 * (1 - Math.min(1, p))}px)`;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      for (let i = 0; i < 5; i++) {
        const c = dotRefs.current[i];
        if (!c) continue;
        const [cx, cy, r] = [DOTS[i * 3], DOTS[i * 3 + 1], DOTS[i * 3 + 2]].map((k) => k[0] + k[1] * w + k[2] * h);
        c.setAttribute("cx", String(cx));
        c.setAttribute("cy", String(cy));
        c.setAttribute("r", String(Math.max(0, r)));
      }
      const g = svg.firstElementChild as SVGGElement | null;
      g?.setAttribute("transform", `translate(${w / 2} ${h / 2})`);
    };

    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let moving = false;
      const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / sub;
      for (let s = 0; s < sub; s++) {
        for (let i = 0; i < N; i++) {
          const k = i === 12 ? K_POP : K_RECT;
          const c = i === 12 ? C_POP : C_RECT;
          const a = -k * (x[i] - to[i]) - c * v[i];
          v[i] += a * h;
          x[i] += v[i] * h;
        }
      }
      for (let i = 0; i < N; i++) {
        if (Math.abs(x[i] - to[i]) > 0.01 || Math.abs(v[i]) > 0.05) moving = true;
        else {
          x[i] = to[i];
          v[i] = 0;
        }
      }
      draw();
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (reduce) {
        x.set(to);
        v.fill(0);
        draw();
        return;
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const go = (p: Pose, avVisible?: boolean) => {
      target(p, avVisible);
      kick();
    };

    // estado inicial: cápsula cheia, gota crescendo dentro dela
    target(POSES.big, false);
    x.set(to);
    put(x, 4, POSE_START_BLOB);
    v.fill(0);
    draw();
    kick();
    setView(VIEW_IDLE);

    type Step = [number, () => void];
    const alertSide = { ...SIDE_OFF, warn: true };
    const script: Step[] = [
      [590, () => go(POSES.split)],
      [1250, () => go(POSES.split, true)],
      [1860, () => { go(POSES.pill); setView({ phase: "none", edge: "alert", open: false, side: alertSide }); }],
      [3960, () => { go(POSES.open); setView({ phase: "alert", edge: "none", open: true, side: { ...SIDE_OFF, go: true } }); }],
      [5690, () => setView({ phase: "action", edge: "none", open: true, side: { ...SIDE_OFF, next: true } })],
      [7170, () => { go(POSES.pill); setView({ phase: "none", edge: "none", open: false, side: { ...SIDE_OFF, ring: "spin", pen: true } }); }],
      [8520, () => setView({ phase: "none", edge: "work", open: false, side: { ...SIDE_OFF, ring: "check", pen: true } })],
      [9270, () => setView({ phase: "none", edge: "ok", open: false, side: { ...SIDE_OFF, ring: "ok" } })],
      [9870, () => { go(POSES.open); setView({ phase: "summary", edge: "none", open: true, side: { ...SIDE_OFF, ok: true } }); }],
      [10975, () => setView({ phase: "done", edge: "none", open: true, side: { ...SIDE_OFF, ok: true } })],
    ];
    const tail: Step[] = [
      [12180, () => { go(POSES.split); setView(VIEW_IDLE); }],
      [12750, () => go(POSES.split, false)],
      [13116, () => go(POSES.big, false)],
    ];

    const timers: number[] = [];
    const schedule = (steps: Step[], base: number) => {
      for (const [t, fn] of steps) timers.push(window.setTimeout(fn, Math.max(0, base + t)));
    };
    const cycle = () => {
      schedule(script, 0);
      if (loop) {
        schedule(tail, 0);
        timers.push(window.setTimeout(cycle, CYCLE));
      }
    };
    cycle();

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (raf) cancelAnimationFrame(raf);
    };
  }, [loop, run]);

  // palavras da fase atual
  const content = useMemo(() => {
    const words = (s: string) => s.split(/\s+/).filter(Boolean);
    switch (view.phase) {
      case "alert":
        return {
          badges: [<span key="w" className="lai-badge is-warn" style={{ "--d": "0ms" } as CSSProperties}>!</span>],
          words: words(alert).map((w) => ({ w, muted: false })),
        };
      case "action":
        return {
          badges: [<span key="l" className="lai-badge is-lime" style={{ "--d": "0ms" } as CSSProperties}><SparkIcon /></span>],
          words: [...words(action).map((w) => ({ w, muted: false })), ...words(actionHint).map((w) => ({ w, muted: true }))],
        };
      case "summary":
        return {
          badges: [<span key="g" className="lai-badge is-green" style={{ "--d": "0ms" } as CSSProperties}>{count}</span>],
          words: [{ w: String(count), muted: false }, ...words(summary).map((w) => ({ w, muted: false }))],
        };
      case "done":
        return {
          badges: [
            <span key="l" className="lai-badge is-lime" style={{ "--d": "0ms" } as CSSProperties}><SparkIcon /></span>,
            ...iconList.map((icon, i) => (
              <span key={i} className="lai-badge is-app" style={{ "--d": `${(i + 1) * 70}ms` } as CSSProperties}>{icon}</span>
            )),
          ],
          words: words(done).map((w) => ({ w, muted: false })),
        };
      default:
        return null;
    }
  }, [view.phase, alert, action, actionHint, summary, count, done, iconList]);

  const wordBase = view.phase === "done" ? 330 : 140;
  const s = view.side;
  const cls = (base: string, on: boolean) => (on ? `${base} is-on` : base);
  const shellCls = ["lai-shell", view.edge !== "none" ? `is-${view.edge}` : ""].filter(Boolean).join(" ");

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Ilha de alertas"
      className={["lai-root", fixed ? "is-fixed" : "", className].filter(Boolean).join(" ")}
      style={style}
    >
      <style>{CSS}</style>
      {frame && !fixed ? <div className="lai-frame" /> : null}
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <filter id={gooId}>
          <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" />
        </filter>
      </svg>
      <div className="lai-stage" onClick={() => setRun((r) => r + 1)}>
        <div className="lai-goo" style={{ filter: `url(#${gooId})` }}>
          <div ref={blob1Ref} />
          <div ref={blob2Ref} />
        </div>
        <div ref={shellRef} className={shellCls}>
          <div className="lai-body">
            {content ? (
              <>
                <div className="lai-badges">{content.badges}</div>
                <div className="lai-text">
                  {content.words.map((w, i) => (
                    <span
                      key={`${view.phase}-${i}`}
                      className={w.muted ? "lai-word is-muted" : "lai-word"}
                      style={{ "--d": `${wordBase + i * 60}ms` } as CSSProperties}
                    >
                      {w.w}
                    </span>
                  ))}
                </div>
              </>
            ) : null}
          </div>
          <div className="lai-side">
            <span className={cls("lai-warn", s.warn)}>!</span>
            <span className={cls("lai-go", s.go)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
            </span>
            <span className={cls("lai-next", s.next)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 7 5 5-5 5" /></svg>
            </span>
            <span className={`lai-ring${s.ring === "spin" ? " is-spin" : s.ring === "check" || s.ring === "ok" ? " is-check" : ""}${s.ring === "ok" ? " is-ok" : ""}`}>
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <circle className="lai-arc" cx="16" cy="16" r="13" />
                <path className="lai-tick" d="m11 16.5 3.4 3.3L21.5 12.6" />
              </svg>
            </span>
            <span className={cls("lai-pen", s.pen)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 5.5l3 3L9 18l-4 1 1-4z" /></svg>
            </span>
            <span className={cls("lai-ok", s.ok)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 12.5 3.6 3.5 7.4-8" /></svg>
            </span>
          </div>
        </div>
        <div ref={avRef} className="lai-avatar">
          <svg ref={svgRef} aria-hidden="true" viewBox="0 0 49 32">
            <g>
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} ref={(el) => { dotRefs.current[i] = el; }} r="0" />
              ))}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
