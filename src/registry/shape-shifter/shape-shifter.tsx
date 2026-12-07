"use client";

import { animate } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";

export interface ShapeShifterProps {
  /** Lado do mascote em pixels (limitado à largura do contêiner). */
  size?: number;
  /** Tempo em cada forma, em ms. 0 desliga a troca automática (o clique ainda troca). */
  interval?: number;
  className?: string;
  style?: CSSProperties;
}

/* Todas as medidas abaixo estão num quadro de 320 x 320 e são escaladas ao tamanho real. */
const BOX = 320;
const N = 96; // amostras do contorno, em passo angular igual, a partir de -180 graus

const SPHERE = Array.from({ length: N }, () => 101.1);
const BEAR = [80, 90.7, 98.5, 103.8, 107.4, 109.7, 110.7, 110.6, 109.2, 106.8, 102.8, 97.1, 88.6, 73.2, 70.3, 70, 69.8, 69.5, 69.4, 69.2, 69.1, 68.9, 68.9, 68.8, 68.8, 68.8, 68.9, 68.9, 69.1, 69.2, 69.4, 69.5, 69.8, 70, 70.3, 72.9, 88.8, 97.5, 103.4, 107.4, 110.1, 111.4, 111.7, 110.6, 108.4, 104.8, 99.6, 92.1, 80.8, 85.5, 91.3, 94.4, 95.7, 95.4, 93.4, 89.4, 83.2, 80.9, 81.4, 81.8, 82.3, 82.6, 83, 83.3, 83.6, 83.9, 84.1, 84.3, 84.5, 84.6, 84.7, 84.8, 84.8, 84.8, 84.7, 84.6, 84.5, 84.3, 84.1, 83.9, 83.6, 83.3, 83, 82.6, 82.3, 81.8, 81.4, 80.9, 83.2, 89.4, 93.4, 95.4, 95.7, 94.4, 91.3, 85.4];
const STAR = [107.2, 105.8, 101.6, 95.5, 89.3, 84.5, 82.5, 83.9, 88.3, 94.5, 100.9, 105.7, 107.7, 106.2, 101.8, 95.6, 89.4, 84.7, 82.8, 84.5, 89, 95.3, 101.5, 106.1, 107.8, 106.1, 101.5, 95.3, 89, 84.5, 82.8, 84.7, 89.4, 95.6, 101.8, 106.2, 107.7, 105.7, 100.9, 94.5, 88.3, 83.9, 82.5, 84.5, 89.3, 95.5, 101.6, 105.8, 107.2, 105.2, 100.3, 93.9, 87.7, 83.4, 82, 84, 88.7, 95, 101, 105.3, 106.8, 104.9, 100.1, 93.9, 87.7, 83.2, 81.7, 83.5, 88.1, 94.3, 100.4, 104.9, 106.6, 104.9, 100.4, 94.3, 88.1, 83.5, 81.7, 83.2, 87.7, 93.9, 100.1, 104.9, 106.8, 105.3, 101, 95, 88.7, 84, 82, 83.4, 87.7, 93.9, 100.3, 105.2];
const BLOB = [83.4, 84.8, 85.5, 85.5, 84.8, 83.4, 81.4, 78.6, 74.9, 70.4, 64.7, 61.2, 61.5, 71.3, 79.9, 85.7, 89.8, 92.8, 94.9, 95.9, 96.2, 95.9, 95.2, 94.4, 94, 94.1, 94.8, 95.8, 96.6, 96.8, 96.3, 94.6, 92, 88.3, 83, 75.2, 61.9, 59.5, 61.4, 68.9, 75.8, 80.8, 84.5, 87.2, 89.1, 90, 90.2, 89.6, 88.2, 85.9, 82.7, 79.3, 80.1, 85.8, 91.2, 94.9, 97.5, 99, 99.5, 99, 97.5, 94.9, 91.1, 85.9, 80.5, 77.8, 77.3, 77.6, 77.9, 78.6, 79.7, 80.9, 81.8, 82.1, 81.7, 80.8, 79.5, 78.2, 77.3, 77.2, 78.9, 82.7, 87.9, 91.8, 94.6, 96.2, 96.9, 96.5, 95.2, 92.8, 89.2, 84, 78.2, 76.4, 78.7, 81.4];

type Eye = { x: number; y: number; w: number; h: number; rot: number; radius: string };

type Shape = { radii: number[]; palette: 0 | 1; eyes: [Eye, Eye] };

const OVAL = "50%";
const EGG = "50% 50% 46% 46% / 52% 52% 48% 48%";

const SHAPES: Shape[] = [
  {
    radii: SPHERE,
    palette: 0,
    eyes: [
      { x: 176.32, y: 162.88, w: 20.48, h: 40.32, rot: -7, radius: "999px" },
      { x: 220.8, y: 152.32, w: 16, h: 40.96, rot: -7, radius: "999px" },
    ],
  },
  {
    radii: BEAR,
    palette: 1,
    eyes: [
      { x: 127.04, y: 158.72, w: 44.16, h: 55.04, rot: 0, radius: OVAL },
      { x: 168.8, y: 158.72, w: 44.48, h: 55.04, rot: 0, radius: OVAL },
    ],
  },
  {
    radii: STAR,
    palette: 0,
    eyes: [
      { x: 112.32, y: 158.4, w: 40.96, h: 54.4, rot: 5, radius: EGG },
      { x: 171.84, y: 158.4, w: 39.04, h: 54.4, rot: 8, radius: EGG },
    ],
  },
  {
    radii: BLOB,
    palette: 0,
    eyes: [
      { x: 107.36, y: 149.44, w: 43.2, h: 47.36, rot: 0, radius: OVAL },
      { x: 162.56, y: 149.6, w: 42.24, h: 47.04, rot: 0, radius: OVAL },
    ],
  },
];

/* Duas paletas: a clara serve à esfera, à estrela e ao blob; a escura, ao urso. */
const PALETTES = [
  "radial-gradient(30% 34% at 80% 26%, rgb(95 142 164) 0%, rgb(95 142 164 / 0) 100%), radial-gradient(14% 28% at 84% 52%, rgb(108 159 182) 0%, rgb(108 159 182 / 0) 100%), radial-gradient(36% 30% at 31% 29%, rgb(134 168 255) 25%, rgb(134 168 255 / 0) 100%), radial-gradient(24% 22% at 57% 43%, rgb(157 225 247) 0%, rgb(157 225 247 / 0) 100%), radial-gradient(17% 15% at 38% 61%, rgb(181 219 238) 0%, rgb(181 219 238 / 0) 100%), radial-gradient(14% 24% at 18% 54%, rgb(80 104 162) 0%, rgb(80 104 162 / 0) 100%), radial-gradient(15% 13% at 25% 74%, rgb(95 122 169) 0%, rgb(95 122 169 / 0) 100%), linear-gradient(rgb(139 209 236), rgb(139 209 236))",
  "radial-gradient(16% 18% at 80% 38%, rgb(31 38 53) 0%, rgb(31 38 53 / 0) 100%), radial-gradient(16% 14% at 63% 42%, rgb(192 200 216) 0%, rgb(192 200 216 / 0) 100%), radial-gradient(22% 18% at 24% 41%, rgb(133 192 227) 10%, rgb(133 192 227 / 0) 100%), radial-gradient(22% 14% at 47% 34%, rgb(141 195 216) 0%, rgb(141 195 216 / 0) 100%), radial-gradient(22% 13% at 33% 58%, rgb(51 70 92) 20%, rgb(51 70 92 / 0) 100%), radial-gradient(14% 14% at 70% 64%, rgb(43 57 76) 0%, rgb(43 57 76 / 0) 100%), radial-gradient(22% 10% at 50% 75%, rgb(124 182 208) 0%, rgb(124 182 208 / 0) 100%), linear-gradient(rgb(95 142 168), rgb(95 142 168))",
];

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/* Mola do contorno e da entrada: rápida e com um leve salto. */
const SPRING = { type: "spring", stiffness: 3700, damping: 85, mass: 1 } as const;

/** Curva fechada suave (Catmull-Rom → Bézier) pelas amostras polares, já na escala do contêiner. */
function pathFor(radii: ArrayLike<number>, k: number): string {
  const pts: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = -Math.PI + (i / N) * Math.PI * 2;
    pts.push((BOX / 2 + Math.cos(a) * radii[i]) * k, (BOX / 2 + Math.sin(a) * radii[i]) * k);
  }
  const f = (n: number) => Math.round(n * 100) / 100;
  const at = (i: number, c: number) => pts[(((i % N) + N) % N) * 2 + c];
  let d = `M ${f(at(0, 0))} ${f(at(0, 1))}`;
  for (let i = 0; i < N; i++) {
    const c1x = at(i, 0) + (at(i + 1, 0) - at(i - 1, 0)) / 6;
    const c1y = at(i, 1) + (at(i + 1, 1) - at(i - 1, 1)) / 6;
    const c2x = at(i + 1, 0) - (at(i + 2, 0) - at(i, 0)) / 6;
    const c2y = at(i + 1, 1) - (at(i + 2, 1) - at(i, 1)) / 6;
    d += ` C ${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(at(i + 1, 0))} ${f(at(i + 1, 1))}`;
  }
  return `path("${d} Z")`;
}

const pct = (v: number) => `${(v / BOX) * 100}%`;
const fill: CSSProperties = { position: "absolute", inset: 0 };

export function ShapeShifter({ size = 320, interval = 2000, className, style }: ShapeShifterProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const eyeRefs = useRef<(HTMLSpanElement | null)[]>([null, null]);

  useEffect(() => {
    const root = rootRef.current;
    const body = bodyRef.current;
    const face = faceRef.current;
    if (!root || !body || !face) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let k = root.clientWidth / BOX || 1;
    let scale = 0;
    let current = 0;
    const radii = Float32Array.from(SPHERE);
    let visible = false;
    let started = false;
    let stopped = false;
    let morph: { stop: () => void } | null = null;
    let intro: { stop: () => void } | null = null;
    let cycle: ReturnType<typeof setInterval> | undefined;
    let blinkTimer: ReturnType<typeof setTimeout> | undefined;
    let raf = 0;
    let floatX = 0;
    let floatY = 0;

    const paint = () => {
      body.style.clipPath = pathFor(radii, k);
      body.style.transform = `scale(${scale})`;
      face.style.transform = `translate(${floatX * k}px, ${floatY * k}px) scale(${scale})`;
    };

    const applyShape = (i: number) => {
      const shape = SHAPES[i];
      layerRefs.current.forEach((el, p) => el && (el.style.opacity = p === shape.palette ? "1" : "0"));
      shape.eyes.forEach((e, n) => {
        const el = eyeRefs.current[n];
        if (!el) return;
        el.style.left = pct(e.x);
        el.style.top = pct(e.y);
        el.style.width = pct(e.w);
        el.style.height = pct(e.h);
        el.style.borderRadius = e.radius;
        el.dataset.rot = String(e.rot);
        el.style.transform = `rotate(${e.rot}deg) scaleY(1)`;
      });
    };

    const goTo = (i: number) => {
      current = i;
      applyShape(i);
      morph?.stop();
      if (reduced) {
        radii.set(SHAPES[i].radii);
        paint();
        return;
      }
      const from = Float32Array.from(radii);
      const to = SHAPES[i].radii;
      morph = animate(0, 1, {
        ...SPRING,
        onUpdate: (p) => {
          for (let n = 0; n < N; n++) radii[n] = from[n] + (to[n] - from[n]) * p;
          paint();
        },
      });
    };

    const next = () => goTo((current + 1) % SHAPES.length);

    const armCycle = () => {
      clearInterval(cycle);
      if (interval > 0 && visible && started) cycle = setInterval(next, interval);
    };

    const blink = () => {
      blinkTimer = setTimeout(() => {
        const set = (v: number) =>
          eyeRefs.current.forEach((el) => el && (el.style.transform = `rotate(${el.dataset.rot ?? 0}deg) scaleY(${v})`));
        set(0.06);
        setTimeout(() => !stopped && set(1), 110);
        blink();
      }, 1300 + Math.random() * 1300);
    };

    const start = () => {
      started = true;
      applyShape(0);
      if (reduced) {
        scale = 1;
        paint();
      } else {
        intro = animate(0, 1, {
          ...SPRING,
          onUpdate: (v) => {
            scale = v;
            paint();
          },
        });
        blink();
      }
      armCycle();
    };

    const t0 = performance.now();
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      floatX = 2.4 * Math.sin(t * 1.58 - 0.6);
      floatY = 2.5 * Math.sin(t * 1.27 - 1.1);
      if (started) paint();
      raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) {
        if (!started) start();
        if (!reduced) raf = requestAnimationFrame(loop);
      }
      armCycle();
    });
    io.observe(root);

    const ro = new ResizeObserver(() => {
      k = root.clientWidth / BOX || 1;
      if (started) paint();
    });
    ro.observe(root);

    const onClick = () => {
      next();
      armCycle();
    };
    root.addEventListener("click", onClick);

    return () => {
      stopped = true;
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      clearInterval(cycle);
      clearTimeout(blinkTimer);
      morph?.stop();
      intro?.stop();
      root.removeEventListener("click", onClick);
    };
  }, [interval]);

  return (
    <div
      ref={rootRef}
      className={className}
      style={{ position: "relative", width: `min(${size}px, 100%, 66vw)`, aspectRatio: "1 / 1", ...style }}
    >
      <button
        type="button"
        aria-label="Trocar de forma"
        className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        style={{ ...fill, border: 0, padding: 0, background: "none", cursor: "pointer", borderRadius: "50%", color: "inherit" }}
      >
        <div ref={bodyRef} style={{ ...fill, transformOrigin: "50% 50%", clipPath: "circle(0px)" }}>
          {PALETTES.map((bg, i) => (
            <div
              key={i}
              ref={(el) => {
                layerRefs.current[i] = el;
              }}
              style={{ ...fill, background: bg, opacity: i === 0 ? 1 : 0, transition: "opacity 0.16s linear" }}
            />
          ))}
          <div
            style={{ ...fill, backgroundImage: GRAIN, backgroundSize: "198px auto", opacity: 0.75, mixBlendMode: "soft-light" }}
          />
        </div>
        <div ref={faceRef} style={{ ...fill, pointerEvents: "none", transformOrigin: "50% 50%" }}>
          {SHAPES[0].eyes.map((e, n) => (
            <span
              key={n}
              ref={(el) => {
                eyeRefs.current[n] = el;
              }}
              style={{
                position: "absolute",
                left: pct(e.x),
                top: pct(e.y),
                width: pct(e.w),
                height: pct(e.h),
                borderRadius: e.radius,
                background: "rgb(247 247 247)",
                transform: `rotate(${e.rot}deg) scaleY(1)`,
                transition: "transform 0.08s",
              }}
            />
          ))}
        </div>
      </button>
    </div>
  );
}
