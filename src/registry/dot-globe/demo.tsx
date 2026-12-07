"use client";

import { DotGlobe, type DotGlobeProps } from "./dot-globe";

/** Palco da prévia: o globo encolhe para caber na altura e na largura disponíveis (celular). */
export function Demo(props: DotGlobeProps) {
  const size = props.size ?? 420;
  return (
    <div className="absolute inset-6 grid place-items-center" style={{ containerType: "size" }}>
      <DotGlobe {...props} style={{ width: `min(${size}px, 100cqw, 100cqh)`, ...props.style }} />
    </div>
  );
}
