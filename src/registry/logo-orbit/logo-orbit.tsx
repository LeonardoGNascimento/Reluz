"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export type LogoOrbitLogo = {
  /** Nome do logo: vira o aria-label e o texto do rótulo no hover. */
  name: string;
  /** O desenho (normalmente um <svg viewBox="0 0 24 24"> que usa currentColor). */
  icon: ReactNode;
  /** Cor mostrada no hover. Sem ela o logo continua na cor do texto. */
  color?: string;
};

export type LogoOrbitRing = {
  logos: LogoOrbitLogo[];
  /** Diâmetro do anel como fração da largura (1 = a caixa toda). */
  radius: number;
  /** Segundos por volta. Negativo gira ao contrário. */
  lap: number;
};

export type LogoOrbitProps = {
  /** Cada anel: os logos, o diâmetro (fração da largura) e os segundos por volta. */
  rings: LogoOrbitRing[];
  /** Quanto o anel deita: o raio vertical é esta fração do horizontal. */
  tilt?: number;
  /** Congela num quadro. */
  paused?: boolean;
  /** O que os logos circulam. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const SLOT = 44;
const SSR_W = 600;
const SSR_H = 375;
const TAU = Math.PI * 2;

type Placed = { x: number; y: number; scale: number; opacity: number; front: boolean };

function place(w: number, h: number, ring: LogoOrbitRing, tilt: number, phase: number, i: number): Placed {
  const a = phase + (i / ring.logos.length) * TAU;
  const rx = (ring.radius * w) / 2;
  const s = Math.sin(a);
  const t = (s + 1) / 2;
  return {
    x: w / 2 + rx * Math.cos(a),
    y: h / 2 + rx * tilt * s,
    scale: 0.7 + 0.35 * t,
    opacity: 0.28 + 0.72 * t,
    front: s > 0,
  };
}

function transformOf(p: Placed) {
  return `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%) scale(${p.scale.toFixed(3)})`;
}

export function LogoOrbit({ rings, tilt = 0.42, paused = false, children, className, style }: LogoOrbitProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const live = useRef({ rings, tilt, paused });
  const hovering = useRef(0);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    live.current = { rings, tilt, paused };
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = root.clientWidth || SSR_W;
    let h = root.clientHeight || SSR_H;
    const ro = new ResizeObserver(() => {
      w = root.clientWidth || SSR_W;
      h = root.clientHeight || SSR_H;
      draw();
    });
    ro.observe(root);

    const phases: number[] = [];
    let speed = 1;
    let raf = 0;
    let last = 0;
    let visible = true;

    function draw() {
      const { rings: rs, tilt: tl } = live.current;
      rs.forEach((ring, r) => {
        const phase = phases[r] ?? 0;
        ring.logos.forEach((_, i) => {
          const el = itemRefs.current[r]?.[i];
          if (!el) return;
          const p = place(w, h, ring, tl, phase, i);
          el.style.transform = transformOf(p);
          el.style.opacity = p.opacity.toFixed(3);
          el.style.zIndex = p.front ? "3" : "1";
        });
      });
    }

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const { rings: rs, paused: pz } = live.current;
      const target = pz || hovering.current > 0 || reduce.matches ? 0 : 1;
      speed += (target - speed) * (1 - Math.exp(-dt / 0.1));
      if (Math.abs(target - speed) < 0.001) speed = target;
      rs.forEach((ring, r) => {
        phases[r] = (phases[r] ?? 0) + (dt * speed * TAU) / (ring.lap || 1);
      });
      draw();
      schedule();
    }

    function schedule() {
      if (raf || !visible || document.hidden) return;
      raf = requestAnimationFrame(frame);
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        last = 0;
        schedule();
      }
    });
    io.observe(root);
    const onVis = () => {
      last = 0;
      schedule();
    };
    document.addEventListener("visibilitychange", onVis);
    draw();
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: "relative",
        isolation: "isolate",
        width: "min(600px, 100%)",
        aspectRatio: "16 / 10",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          display: "grid",
          placeItems: "center",
          padding: "0 18%",
          textAlign: "center",
          pointerEvents: "none",
        }}
      >
        <div style={{ pointerEvents: "auto" }}>{children}</div>
      </div>
      {rings.map((ring, r) =>
        ring.logos.map((logo, i) => {
          const id = `${r}-${i}`;
          const on = active === id;
          const p = place(SSR_W, SSR_H, ring, tilt, 0, i);
          return (
            <div
              key={id}
              ref={(el) => {
                (itemRefs.current[r] ??= [])[i] = el;
              }}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                willChange: "transform",
                transform: transformOf(p),
                opacity: p.opacity,
                zIndex: p.front ? 3 : 1,
              }}
            >
              <button
                type="button"
                aria-label={logo.name}
                onPointerEnter={() => {
                  hovering.current += 1;
                  setActive(id);
                }}
                onPointerLeave={() => {
                  hovering.current = Math.max(0, hovering.current - 1);
                  setActive((a) => (a === id ? null : a));
                }}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  hovering.current += 1;
                  setActive(id);
                }}
                onBlur={() => {
                  setActive((a) => {
                    if (a === id) hovering.current = Math.max(0, hovering.current - 1);
                    return a === id ? null : a;
                  });
                }}
                className="focus-visible:outline-2 focus-visible:outline-current"
                style={{
                  position: "relative",
                  display: "grid",
                  placeItems: "center",
                  width: SLOT,
                  height: SLOT,
                  padding: 0,
                  border: 0,
                  borderRadius: "50%",
                  background: "none",
                  color: "inherit",
                  cursor: "pointer",
                  touchAction: "manipulation",
                }}
              >
                <span
                  aria-hidden="true"
                  className="[&>svg]:h-full [&>svg]:w-full [&>svg]:fill-current"
                  style={{
                    display: "block",
                    width: 28,
                    height: 28,
                    color: on && logo.color ? logo.color : undefined,
                    scale: on ? 1.12 : 1,
                    transition: "color 0.2s, scale 0.2s",
                  }}
                >
                  {logo.icon}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: "50%",
                    marginTop: 4,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "currentcolor",
                    whiteSpace: "nowrap",
                    pointerEvents: "none",
                    opacity: on ? 1 : 0,
                    translate: on ? "-50% 0" : "-50% -4px",
                    transition: "opacity 0.15s, translate 0.15s",
                  }}
                >
                  <span style={{ color: "#fff", mixBlendMode: "difference", fontSize: 12, fontWeight: 500 }}>
                    {logo.name}
                  </span>
                </span>
              </button>
            </div>
          );
        }),
      )}
    </div>
  );
}
