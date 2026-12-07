"use client";

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";

export type MascotShape =
  | "quadradinho"
  | "nuvem"
  | "gota"
  | "bolha"
  | "pilula"
  | "triangulo"
  | "pentagono"
  | "fantasma";
export type MascotEyes = "ovais" | "tracos" | "pontos" | "felpudos";
export type MascotMood = "idle" | "think" | "work" | "talk" | "ask" | "done" | "sleep";
export type MascotBadge = "brilho" | "asterisco" | "espiral" | "cubo" | "raio" | ReactNode;

export const MASCOT_COLORS = {
  laranja: "#f08a24",
  verde: "#3ecf8e",
  roxo: "#8b5cf6",
  azul: "#3b93f0",
  rosa: "#ec5f9a",
  vermelho: "#e5484d",
  amarelo: "#f2c230",
  ciano: "#2bb8c9",
  lima: "#9ac93a",
  grafite: "#5b5b63",
} as const;

export type MascotProps = {
  shape?: MascotShape;
  eyes?: MascotEyes;
  mood?: MascotMood;
  color?: string;
  badge?: MascotBadge;
  typing?: boolean;
  size?: number;
  follow?: boolean;
  still?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
};

export type MascotMember = {
  name: string;
  shape?: MascotShape;
  eyes?: MascotEyes;
  mood?: MascotMood;
  color?: string;
  badge?: MascotBadge;
};

export type MascotGroupProps = {
  members: MascotMember[];
  size?: number;
  typing?: boolean;
  className?: string;
  style?: CSSProperties;
};

/* ---------- geometria dos corpos ---------- */

const N = 64;
const TAU = Math.PI * 2;
const ANG = Array.from({ length: N }, (_, i) => (i / N) * TAU - Math.PI / 2);

function smooth(r: number[], passes: number) {
  let a = r;
  for (let p = 0; p < passes; p++) a = a.map((_, i) => (a[(i + N - 1) % N] + 2 * a[i] + a[(i + 1) % N]) / 4);
  return a;
}

function polygon(sides: number, radius: number) {
  const seg = TAU / sides;
  return smooth(
    ANG.map((t) => {
      const local = (((t + Math.PI / 2) % seg) + seg) % seg;
      return (radius * Math.cos(seg / 2)) / Math.cos(local - seg / 2);
    }),
    5,
  );
}

function build(shape: MascotShape): number[] {
  switch (shape) {
    case "bolha":
      return ANG.map(() => 100);
    case "quadradinho":
      return smooth(
        ANG.map((t) => 112 / Math.pow(Math.pow(Math.abs(Math.cos(t)), 4.5) + Math.pow(Math.abs(Math.sin(t)), 4.5), 1 / 4.5)),
        1,
      );
    case "pilula":
      return ANG.map((t) => 1 / Math.pow(Math.pow(Math.abs(Math.cos(t)) / 128, 3.2) + Math.pow(Math.abs(Math.sin(t)) / 74, 3.2), 1 / 3.2));
    case "nuvem": {
      const cs = [[-50, 16, 50], [0, -18, 60], [52, 12, 48], [0, 30, 46]];
      return smooth(
        ANG.map((t) => {
          const ux = Math.cos(t);
          const uy = Math.sin(t);
          let best = 0;
          for (const [cx, cy, R] of cs) {
            const b = ux * cx + uy * cy;
            const disc = b * b - (cx * cx + cy * cy) + R * R;
            if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc));
          }
          return uy > 0.05 ? Math.min(best, 74 / uy) : best;
        }),
        2,
      );
    }
    case "gota":
      return smooth(
        ANG.map((t) => {
          const d = Math.abs(((t + Math.PI / 2 + Math.PI) % TAU) - Math.PI); // distância ao topo
          return 88 + 42 * Math.exp(-(d * d) / 0.16);
        }),
        2,
      );
    case "triangulo":
      return polygon(3, 118);
    case "pentagono":
      return polygon(5, 108);
    case "fantasma":
      return smooth(
        ANG.map((t) => {
          const c = Math.cos(t);
          const s = Math.sin(t);
          if (s <= 0) return 98;
          const wave = 88 + 9 * Math.cos((c * 98 * Math.PI) / 33);
          return Math.min(wave / s, 98 / Math.max(0.001, Math.abs(c)));
        }),
        1,
      );
  }
}

const SHAPES: Record<MascotShape, number[]> = {
  quadradinho: build("quadradinho"),
  nuvem: build("nuvem"),
  gota: build("gota"),
  bolha: build("bolha"),
  pilula: build("pilula"),
  triangulo: build("triangulo"),
  pentagono: build("pentagono"),
  fantasma: build("fantasma"),
};

function bodyPath(r: number[]) {
  const pts = r.map((v, i) => [Math.cos(ANG[i]) * v, Math.sin(ANG[i]) * v] as const);
  let d = "";
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i + N - 1) % N];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % N];
    const p3 = pts[(i + 2) % N];
    if (i === 0) d += `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

/* ---------- estado ao vivo (mutável, fora do React) ---------- */

type Live = {
  r: number[];
  v: number[];
  lx: number;
  ly: number;
  t0: number;
  moodT: number;
  orbit: number;
  blink: number;
  nextBlink: number;
  mood: MascotMood;
};

const ORBITS = [
  { c: "#e5586e", rx: 134, ry: 58, tilt: 0.2, ph: 0, sp: 1.3 },
  { c: "#8b6bd8", rx: 128, ry: 52, tilt: 1.45, ph: 1.2, sp: -1.1 },
  { c: "#58b6dc", rx: 126, ry: 50, tilt: 2.4, ph: 2.1, sp: 1.6 },
  { c: "#7dd08f", rx: 138, ry: 46, tilt: 0.9, ph: 3.0, sp: -1.4 },
  { c: "#d4c453", rx: 120, ry: 44, tilt: -0.5, ph: 4.2, sp: 1.0 },
];

const BADGE_ICONS: Record<string, { stroke: string; d: string }> = {
  brilho: { stroke: "#6aa2ff", d: "M12 3c.8 5 4 8.2 9 9-5 .8-8.2 4-9 9-.8-5-4-8.2-9-9 5-.8 8.2-4 9-9Z" },
  asterisco: { stroke: "#f08a5a", d: "M12 4v16M5 8l14 8M19 8L5 16" },
  espiral: { stroke: "#e8e8ea", d: "M20 12a8 8 0 1 1-3-6.2M20 4v4h-4" },
  cubo: { stroke: "#e8e8ea", d: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9l8-4.5M12 12v9M12 12L4 7.5" },
  raio: { stroke: "#f2c94c", d: "M13 3L5 13h6l-1 8 8-10h-6l1-8Z" },
};

function renderBadge(badge: MascotBadge) {
  if (typeof badge === "string" && badge in BADGE_ICONS) {
    const b = BADGE_ICONS[badge];
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke={b.stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d={b.d} />
      </svg>
    );
  }
  return badge;
}

const MOOD_LOOK: Record<MascotMood, [number, number]> = {
  idle: [0.85, -0.85],
  think: [0.85, -0.95],
  work: [0.1, 0.35],
  talk: [0.2, -0.6],
  ask: [0.1, -0.5],
  done: [0, -0.2],
  sleep: [0, 0.4],
};

const spring = (x: number, target: number, vel: number, dt: number, k: number, c: number) => {
  const a = -k * (x - target) - c * vel;
  const nv = vel + a * dt;
  return [x + nv * dt, nv] as const;
};

/** Mascote de agente: corpo que se deforma com mola, olhos que piscam e seguem o cursor e órbitas ao pensar. */
export function Mascot({
  shape = "bolha",
  eyes = "ovais",
  mood = "idle",
  color = MASCOT_COLORS.laranja,
  badge,
  typing = false,
  size = 64,
  follow = true,
  still = false,
  label = "Mascote",
  className,
  style,
}: MascotProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rootRef = useRef<HTMLSpanElement>(null);
  const maskBodyRef = useRef<SVGPathElement>(null);
  const eyeLRef = useRef<SVGGElement>(null);
  const eyeRRef = useRef<SVGGElement>(null);
  const groupRef = useRef<SVGGElement>(null);
  const orbitRef = useRef<SVGGElement>(null);
  const extraRef = useRef<SVGGElement>(null);
  const liveRef = useRef<Live | null>(null);
  const cfg = useRef({ shape, eyes, mood, follow, still });
  const pointer = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    cfg.current = { shape, eyes, mood, follow, still };
    const lv = liveRef.current;
    if (lv && lv.mood !== mood) {
      lv.mood = mood;
      lv.moodT = performance.now();
      if (mood === "think") lv.orbit = 1;
    }
  }, [shape, eyes, mood, follow, still]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now0 = performance.now();
    const lv: Live = {
      r: reduce ? SHAPES[cfg.current.shape].slice() : SHAPES.triangulo.slice(),
      v: new Array(N).fill(0),
      lx: MOOD_LOOK[cfg.current.mood][0],
      ly: MOOD_LOOK[cfg.current.mood][1],
      t0: now0,
      moodT: now0,
      orbit: cfg.current.mood === "think" && !reduce ? 1 : 0,
      blink: 0,
      nextBlink: now0 + 1800 + Math.random() * 2000,
      mood: cfg.current.mood,
    };
    liveRef.current = lv;

    const onMove = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let visible = true;
    let last = performance.now();

    const paint = (now: number, dt: number) => {
      const c = cfg.current;
      const target = SHAPES[c.shape];
      const t = (now - lv.t0) / 1000;
      const mt = (now - lv.moodT) / 1000;
      // corpo: cada raio é uma mola até a forma alvo
      let moving = false;
      for (let i = 0; i < N; i++) {
        const [x, v] = spring(lv.r[i], target[i], lv.v[i], dt, 70, 7);
        lv.r[i] = x;
        lv.v[i] = v;
        if (Math.abs(x - target[i]) > 0.05 || Math.abs(v) > 0.05) moving = true;
      }
      void moving;
      const d = bodyPath(lv.r);
      maskBodyRef.current?.setAttribute("d", d);

      // olhar
      let [tx, ty] = MOOD_LOOK[c.mood];
      const rect = root.getBoundingClientRect();
      if (c.follow && !c.still && pointer.current && c.mood !== "sleep") {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = pointer.current.x - cx;
        const dy = pointer.current.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        // 160 é em px de layout; a distância vem em tela (o rect encolhe dentro de um ancestral com transform)
        const sc = root.offsetWidth ? rect.width / root.offsetWidth : 1;
        const k = Math.min(1, dist / (160 * sc));
        tx = (dx / dist) * k;
        ty = (dy / dist) * k;
      }
      const f = 1 - Math.exp(-dt * 9);
      lv.ly += (ty - lv.ly) * f;
      lv.lx += (tx - lv.lx) * f;

      // piscar
      const active = !c.still;
      if (active && now > lv.nextBlink) {
        lv.blink = now;
        lv.nextBlink = now + 2200 + Math.random() * 3200;
      }
      const bp = (now - lv.blink) / 150;
      const blinkK = c.mood === "sleep" ? 0.08 : bp >= 0 && bp < 1 ? 1 - Math.sin(bp * Math.PI) * 0.92 : 1;

      // movimento do humor
      let tr = 0;
      let ty2 = 0;
      let sx = 1;
      let sy = 1;
      let mouth = 0;
      const breath = active ? Math.sin(t * 2.1) : 0;
      sx += breath * 0.012;
      sy -= breath * 0.012;
      if (active) {
        if (c.mood === "work") {
          tr = Math.sin(t * 7) * 4.5;
          ty2 = Math.abs(Math.sin(t * 7)) * -3;
        } else if (c.mood === "talk") {
          const s = Math.max(0, Math.sin(t * 11) * Math.sin(t * 4.3 + 1));
          sy += s * 0.07;
          sx -= s * 0.04;
          mouth = s;
          ty2 = -s * 3;
        } else if (c.mood === "ask") {
          const ph = (t % 1.6) / 1.6;
          const hop = ph < 0.4 ? Math.sin((ph / 0.4) * Math.PI) : 0;
          ty2 = -hop * 26;
          sy += hop * 0.06 - (ph > 0.4 && ph < 0.5 ? 0.08 : 0);
          sx -= hop * 0.04;
        } else if (c.mood === "done") {
          const hop = mt < 0.7 ? Math.abs(Math.sin(mt * Math.PI * 2.2)) * Math.exp(-mt * 3) : 0;
          ty2 = -hop * 34;
        } else if (c.mood === "sleep") {
          sy -= breath * 0.02;
          ty2 = 6;
        } else if (c.mood === "think") {
          tr = Math.sin(t * 1.4) * 2;
        }
      }
      groupRef.current?.setAttribute(
        "transform",
        `translate(0 ${ty2.toFixed(2)}) rotate(${tr.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`,
      );

      // olhos
      const ex = lv.lx * 34;
      const ey = -8 + lv.ly * 38;
      const gap = 23;
      const farL = Math.max(0, -lv.lx);
      const farR = Math.max(0, lv.lx);
      const eyeShape = c.mood === "done" ? "smile" : c.eyes;
      const place = (g: SVGGElement | null, side: -1 | 1) => {
        if (!g) return;
        const far = side === 1 ? farR : farL;
        const near = side === 1 ? farL : farR;
        const scx = (1 - 0.3 * far + 0.08 * near) * (1 - 0.05 * Math.abs(lv.lx));
        const rot = -lv.lx * 17 + (side === 1 ? 6 * lv.lx : 0);
        const px = ex + side * gap * (1 - 0.25 * Math.abs(lv.lx));
        const py = ey - side * lv.lx * 5;
        g.setAttribute(
          "transform",
          `translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${scx.toFixed(3)} ${(blinkK * (1 + mouth * 0.12)).toFixed(3)})`,
        );
        g.setAttribute("data-eyes", eyeShape);
      };
      place(eyeLRef.current, -1);
      place(eyeRRef.current, 1);

      // órbitas (sempre que pensa, caem depois da entrada)
      if (lv.mood === "think" && !reduce) {
        if (mt < 1.1) lv.orbit = 1;
        else lv.orbit = Math.max(0, lv.orbit - dt * 1.1);
      } else lv.orbit = Math.max(0, lv.orbit - dt * 3);
      const og = orbitRef.current;
      if (og) {
        og.setAttribute("opacity", Math.min(1, lv.orbit).toFixed(3));
        const kids = og.children;
        for (let i = 0; i < ORBITS.length; i++) {
          const o = ORBITS[i];
          const a = t * o.sp * 2.2 + o.ph;
          const sq = 0.55 + 0.45 * Math.abs(Math.cos(a));
          const el = kids[i] as SVGElement | undefined;
          el?.setAttribute(
            "transform",
            `rotate(${((o.tilt * 180) / Math.PI + t * o.sp * 28).toFixed(1)}) scale(${(sq * (0.8 + 0.2 * lv.orbit)).toFixed(3)} 1)`,
          );
        }
      }

      // detalhes por humor (!, zzz)
      const ex2 = extraRef.current;
      if (ex2) {
        let show = 0;
        if (c.mood === "ask") show = (t % 1.6) / 1.6 < 0.55 ? 1 : 0.25;
        if (c.mood === "sleep") show = 0.5 + 0.5 * Math.sin(t * 2);
        ex2.setAttribute("opacity", show.toFixed(2));
        ex2.setAttribute("data-mood", c.mood);
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (visible) paint(now, dt);
      raf = requestAnimationFrame(frame);
    };
    paint(now0, 0.016);
    let io: IntersectionObserver | undefined;
    if (!reduce) {
      raf = requestAnimationFrame(frame);
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        last = performance.now();
      });
      io.observe(root);
    } else {
      // movimento reduzido: um quadro final, sem laço
      for (let i = 0; i < 30; i++) paint(now0 + i * 16, 0.016);
    }
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener("pointermove", onMove);
      liveRef.current = null;
    };
  }, []);

  const maskId = `lm-${uid}`;
  return (
    <span
      ref={rootRef}
      role="img"
      aria-label={label}
      className={className}
      style={{ position: "relative", display: "inline-grid", placeItems: "center", flexShrink: 0, width: size, height: size, ...style }}
    >
      <svg
        width={size}
        height={size}
        viewBox="-158 -158 316 316"
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}
      >
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-158" y="-158" width="316" height="316">
            <g ref={groupRef}>
              <path ref={maskBodyRef} fill="#fff" />
              <g ref={eyeLRef} fill="#000" stroke="#000">
                <Eye kind={eyes} done={mood === "done"} />
              </g>
              <g ref={eyeRRef} fill="#000" stroke="#000">
                <Eye kind={eyes} done={mood === "done"} />
              </g>
            </g>
          </mask>
        </defs>
        <g ref={orbitRef} opacity={0} fill="none" strokeWidth={4.5} strokeLinecap="round">
          {ORBITS.map((o, i) => (
            <ellipse key={i} rx={o.rx} ry={o.ry} stroke={o.c} />
          ))}
        </g>
        <g mask={`url(#${maskId})`}>
          <rect x={-158} y={-158} width={316} height={316} fill={color} />
        </g>
        <g ref={extraRef} opacity={0} style={{ transform: "translate(70px,-92px)" }}>
          {mood === "ask" ? (
            <text fontSize={78} fontWeight={800} fill={color} textAnchor="middle" fontFamily="system-ui, sans-serif">
              !
            </text>
          ) : mood === "sleep" ? (
            <text fontSize={54} fontWeight={700} fill={color} textAnchor="middle" fontFamily="system-ui, sans-serif">
              z
            </text>
          ) : null}
        </g>
      </svg>
      {badge ? (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            zIndex: 2,
            right: "-6%",
            top: "-6%",
            width: "34%",
            height: "34%",
            minWidth: 14,
            minHeight: 14,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            background: "#1c1c1f",
            color: "#f5f5f7",
            boxShadow: "0 0 0 max(1.5px, 4%) var(--reluz-mascot-ring, var(--color-subtle, #f3f2ef))",
          }}
        >
          <span style={{ display: "grid", width: "60%", height: "60%" }} className="[&>svg]:h-full [&>svg]:w-full">
            {renderBadge(badge)}
          </span>
        </span>
      ) : null}
      {typing ? <TypingPill /> : null}
    </span>
  );
}

function Eye({ kind, done }: { kind: MascotEyes; done: boolean }) {
  if (done) return <path d="M-13 6Q0 -14 13 6" fill="none" strokeWidth={9} strokeLinecap="round" />;
  switch (kind) {
    case "tracos":
      return <path d="M-13 0H13" fill="none" strokeWidth={9} strokeLinecap="round" />;
    case "pontos":
      return <circle r={11} stroke="none" />;
    case "felpudos":
      return (
        <g stroke="none">
          <ellipse rx={9} ry={19} />
          {[-1, -0.5, 0, 0.5, 1].map((k) => (
            <circle key={k} cx={k * 7} cy={-19 + Math.abs(k) * 4} r={3.4} />
          ))}
          {[-1, -0.5, 0, 0.5, 1].map((k) => (
            <circle key={`b${k}`} cx={k * 7} cy={19 - Math.abs(k) * 4} r={3.4} />
          ))}
        </g>
      );
    default:
      return <rect x={-9} y={-20.5} width={18} height={41} rx={9} stroke="none" />;
  }
}

function TypingPill() {
  return (
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        zIndex: 2,
        right: "-24%",
        bottom: "2%",
        display: "flex",
        alignItems: "center",
        gap: 3,
        padding: "4px 6px",
        borderRadius: 999,
        background: "#1c1c1f",
        boxShadow: "0 0 0 2px var(--reluz-mascot-ring, var(--color-subtle, #f3f2ef))",
      }}
    >
      <style>{`@keyframes reluz-m-dot{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-2px);opacity:1}}
@media (prefers-reduced-motion:reduce){.reluz-m-dot{animation:none!important}}`}</style>
      {[0, 0.15, 0.3].map((d) => (
        <i
          key={d}
          className="reluz-m-dot"
          style={{ width: 4, height: 4, borderRadius: "50%", background: "#e8e8ea", animation: `reluz-m-dot 1.1s ease-in-out ${d}s infinite` }}
        />
      ))}
    </span>
  );
}

/** Equipe: até quatro mascotes pequenos juntos num quadrado, com o indicador de digitando. */
export function MascotGroup({ members, size = 50, typing = false, className, style }: MascotGroupProps) {
  const m = size * 0.52;
  const pos = [
    [0, 0],
    [size - m, 0],
    [0, size * 0.52],
    [size - m, size * 0.52],
  ];
  return (
    <span
      role="group"
      aria-label={members.map((x) => x.name).join(", ")}
      className={className}
      style={{ position: "relative", display: "inline-block", width: size, height: size, flexShrink: 0, ...style }}
    >
      {members.slice(0, 4).map((x, i) => (
        <span key={x.name} style={{ position: "absolute", left: pos[i][0], top: pos[i][1], width: m, height: m }}>
          <Mascot
            shape={x.shape}
            eyes={x.eyes}
            mood={x.mood}
            color={x.color}
            badge={x.badge}
            size={m}
            label={x.name}
            still
            follow={false}
          />
        </span>
      ))}
      {typing ? <TypingPill /> : null}
    </span>
  );
}
