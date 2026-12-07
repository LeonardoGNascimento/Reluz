"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";

export interface AgentNetworkProps {
  /** Quantos agentes a rede chega a ter, contando o do centro. */
  count?: number;
  /** Muda o desenho; o mesmo número desenha a mesma rede. */
  seed?: number;
  /** Milissegundos entre um agente chegar e o próximo. */
  pace?: number;
  /** Falas que aparecem em balões, uma por vez. */
  lines?: string[];
  /** Nomes dos primeiros agentes (o primeiro vai para o primeiro que chega). */
  names?: string[];
  /** Nome do agente do centro. */
  hubLabel?: string;
  /** Cor do anel dos selos; use a cor do fundo onde a rede fica. */
  ringColor?: string;
  className?: string;
  style?: CSSProperties;
}

const W = 1600;
const H = 900;
const COLORS = ["#2fbfa0", "#3ecf8e", "#e8483f", "#f08a24", "#8b5cf6", "#e152b0", "#3b93f0", "#f0b429", "#2fbfa0", "#3ecf8e"];
const EYE = "#ffffff";
const EYE_ON_YELLOW = "#0a0a0c";

const DEFAULT_LINES = [
  "Corrigi em session.ts. Caio, revisa pra mim?",
  "Revisado. Pode subir pro main.",
  "Deploy pronto em 42 s.",
  "Achei dois concorrentes que mudaram o preço.",
  "Bento, me passa o resumo da reunião?",
  "O teste de login falha no Safari. Nina, pega essa?",
];
const DEFAULT_NAMES = ["Lia", "Nina", "Caio", "Bento", "Duda", "Iara", "Rafa", "Teo"];

type Shape = "squircle" | "pill" | "triangle" | "drop" | "hexagon" | "blob";
const SHAPES: Shape[] = ["squircle", "pill", "triangle", "drop", "hexagon", "blob"];
const BADGES = ["refresh", "cube", "robot", "phone", "spark", "asterisk"] as const;
type Badge = (typeof BADGES)[number];
const BADGE_PATH: Record<Badge, { d: string; color: string }> = {
  refresh: { d: "M17 7a7 7 0 1 0 1.5 7.5M17 7V3M17 7h4", color: "#e8e8ea" },
  cube: { d: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9M12 12 4 7.5", color: "#e8e8ea" },
  robot: { d: "M7 9h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2ZM12 5v4M9.5 14h.01M14.5 14h.01", color: "#e8e8ea" },
  phone: { d: "M7 4h10v16H7zM10 8h4", color: "#e8e8ea" },
  spark: { d: "M12 3c.8 5 4 8.2 9 9-5 .8-8.2 4-9 9-.8-5-4-8.2-9-9 5-.8 8.2-4 9-9Z", color: "#6aa2ff" },
  asterisk: { d: "M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9", color: "#f0855a" },
};

interface NodeData {
  x: number;
  y: number;
  size: number;
  color: string;
  shape: Shape;
  badge: Badge | null;
  parent: number;
  float: number;
  dotDur: number;
  dotReverse: boolean;
}

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildNetwork(count: number, seed: number): NodeData[] {
  const r = rng(seed);
  const nodes: NodeData[] = [
    { x: 801, y: 433, size: 72, color: "currentColor", shape: "squircle", badge: null, parent: -1, float: 3, dotDur: 0, dotReverse: false },
  ];
  const deg: number[] = [0];
  const total = Math.max(1, Math.min(count, 140));
  for (let k = 1; k < total; k++) {
    let best: { x: number; y: number; p: number; score: number } | null = null;
    for (let tries = 0; tries < 40; tries++) {
      let p: number;
      if (k <= 5) p = 0;
      else {
        const open = nodes.map((_, i) => i).filter((i) => deg[i] < (i === 0 ? 5 : 3));
        if (!open.length) break;
        p = open[Math.floor(r() * open.length)];
      }
      const ang = r() * Math.PI * 2;
      const dist = 100 + r() * 100;
      const x = nodes[p].x + Math.cos(ang) * dist * 1.1;
      const y = nodes[p].y + Math.sin(ang) * dist * 0.9;
      if (x < 70 || x > W - 70 || y < 70 || y > H - 70) continue;
      let near = Infinity;
      for (const n of nodes) near = Math.min(near, Math.hypot((n.x - x) * 0.85, n.y - y));
      if (near < 92) continue;
      const score = near + r() * 30;
      if (!best || score > best.score) best = { x, y, p, score };
    }
    if (!best) continue;
    deg[best.p]++;
    deg[nodes.length] = 1;
    const idx = nodes.length;
    nodes.push({
      x: Math.round(best.x),
      y: Math.round(best.y),
      size: 40 + r() * 10,
      color: COLORS[Math.floor(r() * COLORS.length)],
      shape: SHAPES[Math.floor(r() * SHAPES.length)],
      badge: r() < 0.7 ? BADGES[Math.floor(r() * BADGES.length)] : null,
      parent: best.p,
      float: [3, 3.6, 4.2, 4.8, 5.4][idx % 5],
      dotDur: 2.2 + Math.floor(r() * 5) * 0.4,
      dotReverse: r() < 0.5,
    });
  }
  return nodes;
}

const EYE_RECT = { x: -9.3, y: -20.6, width: 18.6, height: 41.2, rx: 9.3 };
const EYE1 = "0.87,-0.33,0.45,0.84";
const EYE2 = "0.64,-0.06,0.45,0.84";
const ANCHOR: Record<Shape, [number, number]> = {
  squircle: [19, -42],
  pill: [8, -20],
  triangle: [-3, 22],
  drop: [-4, 24],
  hexagon: [4, -22],
  blob: [12, -26],
};

function BodyShape({ shape, fill }: { shape: Shape; fill: string }) {
  const rounded = { fill, stroke: fill, strokeLinejoin: "round" as const, strokeWidth: 26 };
  switch (shape) {
    case "squircle":
      return <rect x={-86} y={-86} width={172} height={172} rx={44} fill={fill} />;
    case "pill":
      return <rect x={-104} y={-62} width={208} height={124} rx={62} fill={fill} />;
    case "triangle":
      return <polygon points="0,-82 88,66 -88,66" {...rounded} />;
    case "drop":
      return <path d="M0 -112C28 -64 84 -34 84 22A84 84 0 0 1 -84 22C-84 -34 -28 -64 0 -112Z" fill={fill} />;
    case "hexagon":
      return <polygon points="88,0 44,76 -44,76 -88,0 -44,-76 44,-76" {...rounded} />;
    case "blob":
      return <path d="M-100 10C-100 -50 -50 -90 8 -88C70 -86 104 -40 100 14C96 66 50 92 -6 90C-60 88 -100 62 -100 10Z" fill={fill} />;
  }
}

function Mascot({ node, hub, id }: { node: NodeData; hub: boolean; id: string }) {
  const [ax, ay] = ANCHOR[node.shape];
  const eyeFill = node.color === "#f0b429" ? EYE_ON_YELLOW : EYE;
  const eyes = (
    <>
      <rect {...EYE_RECT} transform={`matrix(${EYE1},${ax},${ay})`} />
      <rect {...EYE_RECT} transform={`matrix(${EYE2},${ax + 44},${ay - 15})`} />
    </>
  );
  return (
    <svg viewBox="-158 -158 316 316" className="reluz-an-body" aria-hidden="true">
      {hub ? (
        <>
          <defs>
            <mask id={id} maskUnits="userSpaceOnUse" x={-158} y={-158} width={316} height={316}>
              <g fill="#fff">
                <BodyShape shape="squircle" fill="#fff" />
              </g>
              <g fill="#000">{eyes}</g>
            </mask>
          </defs>
          <g mask={`url(#${id})`}>
            <rect x={-158} y={-158} width={316} height={316} fill="currentColor" />
          </g>
        </>
      ) : (
        <>
          <BodyShape shape={node.shape} fill={node.color} />
          <g fill={eyeFill}>{eyes}</g>
        </>
      )}
    </svg>
  );
}

const CSS = `
.reluz-an{position:relative;width:100%;max-width:640px;margin-inline:auto;color:inherit;user-select:none}
.reluz-an-edges{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:color-mix(in srgb,currentColor 55%,transparent)}
.reluz-an-node{position:absolute;translate:-50% -50%;opacity:0;scale:.3}
.reluz-an.is-on .reluz-an-node{animation:reluz-an-pop .7s cubic-bezier(.34,1.5,.64,1) both}
.reluz-an-node.is-talking{z-index:5}
.reluz-an-edge{opacity:0}
.reluz-an.is-on .reluz-an-edge{animation:reluz-an-fade .6s ease both}
.reluz-an-float{display:flex;flex-direction:column;align-items:center;animation:reluz-an-float var(--float) ease-in-out infinite alternate}
.reluz-an-mascot{position:relative;display:inline-grid;place-items:center;flex-shrink:0}
.reluz-an-body{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.reluz-an-badge{position:absolute;z-index:2;right:-6%;top:-6%;width:34%;height:34%;min-width:14px;min-height:14px;border-radius:50%;display:grid;place-items:center;background:#1c1c1f;box-shadow:0 0 0 max(1.5px,4%) var(--reluz-an-ring)}
.reluz-an-badge svg{width:60%;height:60%}
.reluz-an-typing{position:absolute;z-index:2;right:-24%;bottom:2%;display:flex;align-items:center;gap:3px;padding:4px 6px;border-radius:999px;background:#1c1c1f;box-shadow:0 0 0 2px var(--reluz-an-ring)}
.reluz-an-typing i{width:4px;height:4px;border-radius:50%;background:#e8e8ea;animation:reluz-an-dot 1.1s ease-in-out infinite}
.reluz-an-typing i:nth-child(2){animation-delay:.15s}.reluz-an-typing i:nth-child(3){animation-delay:.3s}
.reluz-an-label{margin-top:6px;white-space:nowrap;font-size:13px;font-weight:600;opacity:.6;line-height:1.25}
.reluz-an-bubble{position:absolute;bottom:calc(100% + 14px);left:50%;translate:-50% 0;width:max-content;max-width:240px;border-radius:14px;padding:10px 14px;font-size:13.5px;font-weight:500;line-height:1.375;background:#232325;color:#f5f5f7;box-shadow:0 10px 30px -12px rgb(0 0 0/.5);transform-origin:50% 100%;animation:reluz-an-say 3.2s cubic-bezier(.16,1,.3,1) both;pointer-events:none}
.reluz-an-node.is-left .reluz-an-bubble{left:-8px;translate:0 0;transform-origin:0 100%}
.reluz-an-node.is-right .reluz-an-bubble{left:auto;right:-8px;translate:0 0;transform-origin:100% 100%}
.reluz-an.is-paused *{animation-play-state:paused!important}
@keyframes reluz-an-pop{from{opacity:0;scale:.3}to{opacity:1;scale:1}}
@keyframes reluz-an-fade{from{opacity:0}to{opacity:1}}
@keyframes reluz-an-float{from{translate:0 -3px}to{translate:0 4px}}
@keyframes reluz-an-say{0%{opacity:0;scale:.85}10%,85%{opacity:1;scale:1}100%{opacity:0;scale:.96}}
@keyframes reluz-an-dot{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-2px);opacity:1}}
@media (prefers-reduced-motion:reduce){.reluz-an *{animation:none!important}.reluz-an-node,.reluz-an-edge{opacity:1!important;scale:1!important}.reluz-an-bubble{opacity:1}}
`;

export function AgentNetwork({
  count = 34,
  seed = 7,
  pace = 130,
  lines = DEFAULT_LINES,
  names = DEFAULT_NAMES,
  hubLabel = "reluz",
  ringColor,
  className,
  style,
}: AgentNetworkProps) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [on, setOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [talk, setTalk] = useState(-1);

  const nodes = useMemo(() => buildNetwork(count, seed), [count, seed]);
  const speakers = useMemo(() => {
    const a = Math.min(8, nodes.length - 1);
    return nodes.length > 2 && a !== 1 ? [a, 1] : nodes.length > 1 ? [1] : [];
  }, [nodes]);
  const typing = useMemo(() => {
    const out: number[] = [];
    for (const f of [0.82, 0.94]) {
      const i = Math.floor(nodes.length * f);
      if (i > 8 && i < nodes.length) out.push(i);
    }
    return out;
  }, [nodes]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.max(0.7, Math.min(1.4, e.contentRect.width / 606))));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // uma fala a cada 3,2 s, alternando entre os falantes
  useEffect(() => {
    if (!speakers.length || !lines.length || paused) return;
    let n = talk < 0 ? 0 : talk + 1;
    const first = talk < 0 ? 3200 : 3200;
    const t = setTimeout(function tick() {
      setTalk(n++);
      timer = setTimeout(tick, 3200);
    }, first);
    let timer: ReturnType<typeof setTimeout> = t;
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speakers, lines, paused]);

  const speaker = talk >= 0 && speakers.length ? speakers[talk % speakers.length] : -1;
  const line = talk >= 0 && lines.length ? lines[talk % lines.length] : "";

  const px = (v: number) => `${v}px`;
  const rootStyle = {
    aspectRatio: `${W} / ${H}`,
    "--reluz-an-ring": ringColor ?? "var(--subtle, #f3f2ef)",
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="Rede de agentes conversando"
      className={["reluz-an", on ? "is-on" : "", paused ? "is-paused" : "", className ?? ""].join(" ").trim()}
      style={rootStyle}
    >
      <style>{CSS}</style>
      <svg viewBox={`0 0 ${W} ${H}`} className="reluz-an-edges" aria-hidden="true">
        {nodes.map((n, k) => {
          if (k === 0) return null;
          const p = nodes[n.parent];
          const delay = k * pace;
          const d = `M${p.x} ${p.y}L${n.x} ${n.y}`;
          const dd = n.dotReverse ? `M${n.x} ${n.y}L${p.x} ${p.y}` : d;
          return (
            <g key={k} className="reluz-an-edge" style={{ animationDelay: `${delay}ms` }}>
              <path d={d} stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeDasharray="0.1 11" fill="none" />
              {k % 3 === 0 && !reduced && (
                <circle r={5} fill={n.color} visibility="hidden">
                  <set attributeName="visibility" to="visible" begin={`${delay / 1000 + 0.6}s`} fill="freeze" />
                  <animateMotion dur={`${n.dotDur}s`} repeatCount="indefinite" begin={`${delay / 1000 + 0.6}s`} path={dd} />
                </circle>
              )}
            </g>
          );
        })}
      </svg>
      {nodes.map((n, k) => {
        const hub = k === 0;
        const size = n.size * scale;
        const name = hub ? hubLabel : names[k - 1];
        const xp = (n.x / W) * 100;
        const side = xp < 32 ? "is-left" : xp > 70 ? "is-right" : "";
        const badge = n.badge ? BADGE_PATH[n.badge] : null;
        return (
          <div
            key={k}
            className={`reluz-an-node ${side} ${speaker === k ? "is-talking" : ""}`}
            style={{ left: `${xp}%`, top: `${(n.y / H) * 100}%`, animationDelay: `${k * pace}ms`, ["--float" as string]: `${n.float}s` }}
          >
            <div className="reluz-an-float">
              <span className="reluz-an-mascot" style={{ width: px(size), height: px(size) }}>
                <Mascot node={n} hub={hub} id={`reluz-an-${uid}-${k}`} />
                {badge && (
                  <span className="reluz-an-badge" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke={badge.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d={badge.d} />
                    </svg>
                  </span>
                )}
                {typing.includes(k) && (
                  <span className="reluz-an-typing" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </span>
              {name && <span className="reluz-an-label" style={{ fontSize: px(Math.max(11, Math.min(15, 13 * scale))) }}>{name}</span>}
            </div>
            {speaker === k && line && (
              <div key={talk} className="reluz-an-bubble" style={{ maxWidth: px(240 * scale), fontSize: px(Math.max(11.5, Math.min(15, 13.5 * scale))) }}>
                {line}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
