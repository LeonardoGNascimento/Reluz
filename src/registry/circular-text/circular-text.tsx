"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export type CircularTextProps = {
  /** Texto ao redor do anel. Termine com um separador para um loop sem emendas. */
  text?: string;
  /** Segundos por volta. 0 deixa o anel parado até ser arrastado. */
  spinDuration?: number;
  onHover?: "slowDown" | "speedUp" | "pause" | "goBonkers";
  direction?: "clockwise" | "counterclockwise";
  draggable?: boolean;
  /** Inclinação 3D em direção ao ponteiro, em graus. */
  hoverTilt?: number;
  /** Inclinação fixa para trás, em graus. */
  tilt?: number;
  size?: number;
  fontSize?: number;
  fontWeight?: number;
  /** Espaço extra entre letras, em em. Vale com fill desligado. */
  letterSpacing?: number;
  color?: string;
  /** Posição da primeira letra, em graus a partir do topo, no sentido horário. */
  startAngle?: number;
  fill?: boolean;
  repeat?: number;
  ring?: boolean;
  ringColor?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const LINE_HEIGHT = 1.45;
const HOVER_FACTOR = { slowDown: 0.25, speedUp: 4, pause: 0, goBonkers: 10 } as const;

export function CircularText({
  text = "RELUZ*COMPONENTES*REACT*",
  spinDuration = 20,
  onHover = "speedUp",
  direction = "clockwise",
  draggable = false,
  hoverTilt = 0,
  tilt = 0,
  size = 200,
  fontSize = 24,
  fontWeight = 900,
  letterSpacing = 0,
  color = "",
  startAngle = 0,
  fill = true,
  repeat = 1,
  ring = false,
  ringColor = "",
  children,
  className,
  style,
}: CircularTextProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [widths, setWidths] = useState<Record<string, number>>({});

  const live = useRef({ angle: 0, vel: 0, hovered: false, dragging: false, visible: true, reduced: false, tau: 0.35 });
  const cfg = useRef({ spinDuration, onHover, direction });
  useEffect(() => {
    cfg.current = { spinDuration, onHover, direction };
  });

  // Mede as letras (só sem fill) para dar a cada uma o espaço natural no arco.
  useEffect(() => {
    if (fill) return;
    const el = rootRef.current;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!el || !ctx) return;
    ctx.font = `${fontWeight} ${fontSize}px ${getComputedStyle(el).fontFamily}`;
    const next: Record<string, number> = {};
    for (const ch of new Set(Array.from(text))) next[ch] = ctx.measureText(ch).width;
    setWidths(next);
  }, [text, fontSize, fontWeight, fill]);

  const letters = useMemo(() => {
    const chars = Array.from(text);
    const copies = Math.max(1, Math.round(repeat));
    const out: { ch: string; angle: number }[] = [];
    if (chars.length === 0) return out;
    if (fill) {
      const total = chars.length * copies;
      for (let i = 0; i < total; i++) out.push({ ch: chars[i % chars.length], angle: startAngle + (i * 360) / total });
      return out;
    }
    const radius = Math.max(size / 2 - (fontSize * LINE_HEIGHT) / 2, 1);
    const toDeg = (px: number) => (px / radius) * (180 / Math.PI);
    for (let c = 0; c < copies; c++) {
      let cursor = 0;
      for (const ch of chars) {
        const w = (widths[ch] ?? fontSize * 0.62) + letterSpacing * fontSize;
        out.push({ ch, angle: startAngle + (c * 360) / copies + toDeg(cursor + w / 2) });
        cursor += w;
      }
    }
    return out;
  }, [text, repeat, fill, startAngle, size, fontSize, letterSpacing, widths]);

  // Loop de rotação: velocidade alvo suavizada, inércia depois do arrasto.
  useEffect(() => {
    const root = rootRef.current;
    const spin = spinRef.current;
    if (!root || !spin) return;
    const s = live.current;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => {
      s.reduced = mq.matches;
    };
    onMq();
    mq.addEventListener("change", onMq);
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting;
    });
    io.observe(root);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!s.visible || s.dragging) return;
      const c = cfg.current;
      const base = c.spinDuration > 0 ? (360 / c.spinDuration) * (c.direction === "clockwise" ? 1 : -1) : 0;
      const target = s.reduced ? 0 : base * (s.hovered ? HOVER_FACTOR[c.onHover] : 1);
      s.vel += (target - s.vel) * (1 - Math.exp(-dt / s.tau));
      s.angle += s.vel * dt;
      spin.style.transform = `rotate(${s.angle.toFixed(3)}deg)`;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // Arrasto: o anel segue o ponteiro; ao soltar, desliza com a velocidade do gesto.
  const drag = useRef({ id: -1, lastAngle: 0, lastT: 0, vel: 0 });
  const pointerAngle = (e: React.PointerEvent) => {
    const r = rootRef.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (!draggable || e.button > 0) return;
    const d = drag.current;
    d.id = e.pointerId;
    d.lastAngle = pointerAngle(e);
    d.lastT = performance.now();
    d.vel = 0;
    live.current.dragging = true;
    live.current.vel = 0;
    rootRef.current?.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = live.current;
    const el = rootRef.current;
    if (hoverTilt && el && tiltRef.current && e.pointerType !== "touch") {
      const r = el.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      tiltRef.current.style.transform = `rotateX(${(-ny * hoverTilt).toFixed(2)}deg) rotateY(${(nx * hoverTilt).toFixed(2)}deg)`;
    }
    const d = drag.current;
    if (!s.dragging || e.pointerId !== d.id) return;
    const a = pointerAngle(e);
    let delta = a - d.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const now = performance.now();
    const dt = Math.max((now - d.lastT) / 1000, 0.001);
    d.vel = d.vel * 0.6 + (delta / dt) * 0.4;
    d.lastAngle = a;
    d.lastT = now;
    s.angle += delta;
    spinRef.current!.style.transform = `rotate(${s.angle.toFixed(3)}deg)`;
  };
  const endDrag = (e: React.PointerEvent) => {
    const s = live.current;
    if (!s.dragging || e.pointerId !== drag.current.id) return;
    s.dragging = false;
    const stale = performance.now() - drag.current.lastT > 120;
    s.vel = stale ? 0 : Math.max(-1800, Math.min(1800, drag.current.vel));
    s.tau = 1.1;
    window.setTimeout(() => {
      s.tau = 0.35;
    }, 1400);
  };
  const onEnter = () => {
    live.current.hovered = true;
    setHovered(true);
  };
  const onLeave = () => {
    live.current.hovered = false;
    setHovered(false);
    if (tiltRef.current) tiltRef.current.style.transform = "";
  };

  const bonkers = hovered && onHover === "goBonkers";

  return (
    <div
      ref={rootRef}
      className={`relative mx-auto select-none rounded-full text-center ${draggable ? "cursor-grab active:cursor-grabbing touch-none" : "cursor-pointer"} ${className ?? ""}`}
      style={{
        width: size,
        height: size,
        fontSize,
        fontWeight,
        lineHeight: LINE_HEIGHT,
        perspective: 500,
        color: color || undefined,
        ...style,
      }}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="absolute inset-0 [transform-style:preserve-3d]" style={{ transform: tilt ? `rotateX(${tilt}deg)` : "none" }}>
        <div
          ref={tiltRef}
          className="absolute inset-0 transition-[transform,scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d]"
          style={{ scale: bonkers ? 0.85 : 1 }}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-[1.3em] rounded-full border-solid transition-opacity duration-[400ms]"
            style={{ borderWidth: 1.5, borderColor: ringColor || "currentColor", opacity: ring ? 1 : 0 }}
          />
          <div ref={spinRef} className="absolute inset-0" role="img" aria-label={text}>
            {letters.map((l, i) => (
              <span
                key={i}
                aria-hidden
                className="absolute inset-0 inline-block whitespace-pre transition-transform duration-500 ease-[cubic-bezier(0,0,0,1)]"
                style={{ transform: `rotate(${l.angle}deg)` }}
              >
                <span>{l.ch}</span>
              </span>
            ))}
          </div>
          {children ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">{children}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
