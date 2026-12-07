"use client";

import { BRAND_NAMES, BrandLogo, brandLabel, type BrandLogoProps } from "./brand-logo";

/** Grade de exemplo: cada logo num ladrilho quadrado com fundo sutil. */
export function Demo({ variant = "color", size = 26, className, style }: BrandLogoProps) {
  return (
    <div
      className={`grid w-full max-w-[640px] grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2 p-4 ${className ?? ""}`}
      style={style}
    >
      {BRAND_NAMES.map((name) => (
        <div
          key={name}
          title={brandLabel(name)}
          className="grid aspect-square place-items-center rounded-[14px] bg-current/[0.04] text-inherit transition-colors hover:bg-current/[0.08]"
        >
          <BrandLogo name={name} variant={variant} size={size} />
        </div>
      ))}
    </div>
  );
}
