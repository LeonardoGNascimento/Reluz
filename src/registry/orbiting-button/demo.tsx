"use client";

import { Syne } from "next/font/google";
import { OrbitingButton, type OrbitingButtonProps } from "./orbiting-button";

const syne = Syne({ subsets: ["latin"] });

/** Aplica a fonte do rótulo (o botão herda `font-family`) e não deixa a pílula estourar em telas estreitas. */
export function Demo({ className, ...props }: OrbitingButtonProps) {
  return (
    <div className={`${syne.className} flex max-w-full justify-center`}>
      <OrbitingButton {...props} className={className} />
    </div>
  );
}
