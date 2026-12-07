"use client";

import { Inter } from "next/font/google";
import { PrismButton, type PrismButtonProps } from "./prism-button";

const inter = Inter({ subsets: ["latin"], axes: ["opsz"] });

/** Palco preto onde a fita de luz aparece; o botão encolhe se a caixa for mais estreita que ele. */
export function Demo({ className, size = 64, ...props }: PrismButtonProps) {
  return (
    <div
      className={`${inter.className} ${className ?? ""}`}
      style={{ display: "grid", placeItems: "center", padding: 24, minHeight: 0, background: "#000", overflow: "hidden" }}
    >
      <PrismButton {...props} size={size} />
    </div>
  );
}
