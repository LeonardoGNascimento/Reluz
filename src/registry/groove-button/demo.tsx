"use client";

import { useEffect, useRef, useState } from "react";
import { Figtree } from "next/font/google";
import { GrooveButton, type GrooveButtonProps } from "./groove-button";

const figtree = Figtree({ subsets: ["latin"] });

/** Palco cinza onde o metal fica bem; encolhe o botão quando a caixa é mais estreita que ele. */
export function Demo({ className, size = 96, ...props }: GrooveButtonProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(size);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const room = el.clientWidth - 48;
      setFit(Math.max(48, Math.min(size, Math.floor(room / 3.3))));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size]);

  return (
    <div
      ref={stage}
      className={`${figtree.className} ${className ?? ""}`}
      style={{ display: "grid", placeItems: "center", padding: 24, background: "linear-gradient(#c1c1c1, #8f8f8f)" }}
    >
      <GrooveButton {...props} size={fit} />
    </div>
  );
}
