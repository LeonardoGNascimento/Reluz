import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export const display: CSSProperties = {
  fontFamily: "var(--font-lp-display), serif",
  fontWeight: 380,
  fontVariationSettings: '"opsz" 72',
};

export const AMBER = "#ffd7a0";

export function H2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2
      className={`text-[clamp(34px,4.6vw,148px)] leading-[1.02] tracking-[-0.02em] text-[#f6f1e7] ${className}`}
      style={display}
    >
      {children}
    </h2>
  );
}

export function Lead({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-5 max-w-[44ch] text-[15px] leading-relaxed text-[#9b978e] md:text-base ${className}`}>{children}</p>;
}

export function ArrowLink({ href, children, big = false }: { href: string; children: ReactNode; big?: boolean }) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2 text-[#f2eee6] underline decoration-[#f2eee6]/25 underline-offset-[7px] transition-colors hover:decoration-[#ffd7a0] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#ffd7a0] ${
        big ? "text-[17px]" : "text-[15px]"
      }`}
    >
      {children}
      <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </Link>
  );
}

export const wrap = "mx-auto w-full max-w-[1440px] px-5 md:px-10 min-[1920px]:max-w-[1900px] min-[1920px]:px-16";
