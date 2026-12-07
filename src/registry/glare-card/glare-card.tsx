"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

export type GlareCardProps = {
  /** Inclinação máxima, em graus. */
  maxTilt?: number;
  /** Intensidade do reflexo, de 0 a 1. */
  glare?: number;
  /** Cor da luz do reflexo. */
  glareColor?: string;
  /** Escala aplicada enquanto o ponteiro está sobre o card. */
  scale?: number;
  /** Distância da perspectiva, em px. Menor = mais dramático. */
  perspective?: number;
  /** Raio dos cantos, em px. */
  radius?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

type Pointer = { x: MotionValue<number>; y: MotionValue<number> };
const PointerContext = createContext<Pointer | null>(null);

const SPRING = { stiffness: 220, damping: 18, mass: 0.7 };

export function GlareCard({
  maxTilt = 14,
  glare = 0.55,
  glareColor = "#ffffff",
  scale = 1.03,
  perspective = 900,
  radius = 20,
  className,
  style,
  children,
}: GlareCardProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  // posição do ponteiro normalizada: -0.5 .. 0.5 (0 = centro)
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const active = useMotionValue(0);
  const sx = useSpring(px, SPRING);
  const sy = useSpring(py, SPRING);
  const sActive = useSpring(active, { stiffness: 180, damping: 22 });
  const sScale = useTransform(sActive, [0, 1], [1, reduce ? 1 : scale]);

  const rotateY = useTransform(sx, (v) => (reduce ? 0 : v * 2 * maxTilt));
  const rotateX = useTransform(sy, (v) => (reduce ? 0 : -v * 2 * maxTilt));

  const gx = useTransform(sx, (v) => `${(v + 0.5) * 100}%`);
  const gy = useTransform(sy, (v) => `${(v + 0.5) * 100}%`);
  const gOpacity = useTransform(sActive, (v) => v * Math.min(1, Math.max(0, glare)));
  const glareBg = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, ${glareColor} 0%, transparent 55%)`;
  // brilho de borda: contorno claro que acompanha a luz
  const rimBg = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, ${glareColor}, transparent 45%)`;

  const move = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      px.set(Math.min(0.5, Math.max(-0.5, (e.clientX - r.left) / r.width - 0.5)));
      py.set(Math.min(0.5, Math.max(-0.5, (e.clientY - r.top) / r.height - 0.5)));
      active.set(1);
    },
    [px, py, active],
  );

  const leave = useCallback(() => {
    px.set(0);
    py.set(0);
    active.set(0);
  }, [px, py, active]);

  return (
    <div
      className={className}
      style={{ perspective, touchAction: "pan-y", ...style }}
      onPointerMove={move}
      onPointerDown={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
      onPointerUp={(e) => e.pointerType !== "mouse" && leave()}
    >
      <PointerContext.Provider value={{ x: sx, y: sy }}>
        <motion.div
          ref={ref}
          data-glare-card
          style={{
            rotateX,
            rotateY,
            scale: sScale,
            borderRadius: radius,
            transformStyle: "preserve-3d",
            willChange: "transform",
          }}
          className="relative h-full w-full"
        >
          {children}
          <motion.div
            aria-hidden
            style={{
              background: glareBg,
              opacity: gOpacity,
              borderRadius: radius,
              mixBlendMode: "soft-light",
              transform: "translateZ(1px)",
            }}
            className="pointer-events-none absolute inset-0"
          />
          <motion.div
            aria-hidden
            style={{
              background: rimBg,
              opacity: gOpacity,
              borderRadius: radius,
              padding: 1,
              mixBlendMode: "overlay",
              mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
              WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
              transform: "translateZ(1px)",
            }}
            className="pointer-events-none absolute inset-0"
          />
        </motion.div>
      </PointerContext.Provider>
    </div>
  );
}

export type GlareCardLayerProps = {
  /** Profundidade em px: positivo sai da tela, negativo afunda. */
  depth?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

function Layer({ depth = 20, className, style, children }: GlareCardLayerProps) {
  const reduce = useReducedMotion();
  const ptr = useContext(PointerContext);
  const fallback = useMotionValue(0);
  const k = reduce ? 0 : depth * 0.35;
  const x = useTransform(ptr?.x ?? fallback, (v) => v * -k);
  const y = useTransform(ptr?.y ?? fallback, (v) => v * -k);
  return (
    <motion.div
      className={className}
      style={{ x, y, z: reduce ? 0 : depth, ...style }}
    >
      {children}
    </motion.div>
  );
}

GlareCard.Layer = Layer;
