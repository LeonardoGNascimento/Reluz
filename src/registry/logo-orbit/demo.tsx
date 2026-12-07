"use client";

import type { ReactNode } from "react";
import { LogoOrbit, type LogoOrbitProps } from "./logo-orbit";

const mark = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

// Marcas fictícias, só formas geométricas.
const RING_A = [
  { name: "Reluz", icon: mark(<circle cx="12" cy="12" r="10" />) },
  { name: "Prisma", icon: mark(<path d="M12 2 23 21H1Z" />) },
  { name: "Cubo", icon: mark(<path d="M12 1.5 21.5 7v10L12 22.5 2.5 17V7ZM12 7 7 9.9v4.2L12 17l5-2.9V9.9Z" fillRule="evenodd" />) },
  { name: "Faísca", icon: mark(<path d="M12 1c.8 6.4 4.6 10.2 11 11-6.4.8-10.2 4.6-11 11-.8-6.4-4.6-10.2-11-11C7.4 11.2 11.2 7.4 12 1Z" />) },
  { name: "Onda", icon: mark(<path d="M1 9c3.5-5 6.5-5 11 0s7.5 5 11 0v5c-3.5 5-6.5 5-11 0S4.5 9 1 14Z" />) },
  { name: "Órbita", icon: mark(<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z" fillRule="evenodd" />) },
  { name: "Trama", icon: mark(<path d="M2 2h8v8H2Zm12 0h8v8h-8ZM2 14h8v8H2Zm12 4a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z" />) },
];

const RING_B = [
  { name: "Pétala", icon: mark(<path d="M12 2c5 3 8 7 8 11a8 8 0 0 1-16 0c0-4 3-8 8-11Z" />) },
  { name: "Zênite", icon: mark(<path d="M12 1 15 9l8 3-8 3-3 8-3-8-8-3 8-3Z" />) },
  { name: "Malha", icon: mark(<path d="M2 3h20v4H2Zm0 7h20v4H2Zm0 7h20v4H2Z" />) },
  { name: "Núcleo", icon: mark(<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z" fillRule="evenodd" />) },
  { name: "Selo", icon: mark(<path d="M12 1l3 2.5 4-.2 1.4 3.8 3.4 2.2-1.4 3.7 1.4 3.7-3.4 2.2L19 22.7l-4-.2L12 25l-3-2.5-4 .2-1.4-3.8L.2 16.7l1.4-3.7L.2 9.3l3.4-2.2L5 3.3l4 .2Z" transform="translate(0 -1) scale(.96)" />) },
  { name: "Brisa", icon: mark(<path d="M2 7h12a3 3 0 1 0-3-3h-3a6 6 0 1 1 6 6H2Zm0 5h17a3 3 0 1 1-3 3h3a6 6 0 1 0-6-6H2Zm0 5h9a2 2 0 1 1-2 2H6a4 4 0 1 0 4-4H2Z" />) },
  { name: "Feixe", icon: mark(<path d="M13 1 4 14h6l-1 9 11-14h-7Z" />) },
  { name: "Arco", icon: mark(<path d="M2 20V12a10 10 0 0 1 20 0v8h-6v-8a4 4 0 0 0-8 0v8Z" />) },
  { name: "Cinta", icon: mark(<path d="M2 4h14l6 8-6 8H2l6-8Z" />) },
  { name: "Quadra", icon: mark(<path d="M3 3h18v18H3Zm5 5v8h8V8Z" fillRule="evenodd" />) },
];

export type LogoOrbitDemoProps = Omit<LogoOrbitProps, "rings" | "children"> & {
  eyebrow?: string;
  title?: string;
  /** Multiplicador da velocidade (1 = padrão). */
  speed?: number;
};

export function Demo({ eyebrow = "A pilha", title = "As ferramentas por trás do Reluz", speed = 1, ...rest }: LogoOrbitDemoProps) {
  const s = speed > 0 ? speed : 0.001;
  return (
    <LogoOrbit
      {...rest}
      rings={[
        { logos: RING_A, radius: 0.72, lap: 42 / s },
        { logos: RING_B, radius: 0.98, lap: -66 / s },
      ]}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        {eyebrow ? <p style={{ margin: 0, fontSize: 13, fontWeight: 500, opacity: 0.6 }}>{eyebrow}</p> : null}
        <h2 style={{ margin: 0, fontSize: 28, lineHeight: 1.15, fontWeight: 600, letterSpacing: "-0.02em", textWrap: "balance" }}>
          {title}
        </h2>
      </div>
    </LogoOrbit>
  );
}
