"use client";

import { GlareCard, type GlareCardProps } from "./glare-card";

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", P052, Georgia, serif';

export function Demo(props: GlareCardProps) {
  return (
    <GlareCard className="aspect-[5/7] w-[min(260px,100%)]" {...props} style={{ color: "#ecebe6", ...props.style }}>
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          borderRadius: props.radius ?? 20,
          background: "linear-gradient(160deg, #34363e 0%, #1f2025 70%)",
          boxShadow: "0 1px 0 rgb(255 255 255 / 0.08) inset, 0 18px 40px -18px rgb(0 0 0 / 0.55)",
          color: "#ecebe6",
        }}
      >
        <svg aria-hidden viewBox="0 0 260 364" className="absolute inset-0 h-full w-full opacity-60">
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx="130" cy="150" r={34 + i * 17} fill="none" stroke="#ecebe6" strokeOpacity={0.09 - i * 0.007} />
          ))}
        </svg>
      </div>

      <GlareCard.Layer depth={34} className="absolute top-[18%] left-1/2 -translate-x-1/2">
        <div
          className="grid size-28 place-items-center rounded-full"
          style={{ background: "#e8d9b5", color: "#1c1b18", boxShadow: "0 10px 24px -8px rgb(0 0 0 / 0.6)" }}
        >
          <span style={{ fontFamily: SERIF, fontSize: 54, lineHeight: 1 }}>L</span>
        </div>
      </GlareCard.Layer>

      <GlareCard.Layer depth={18} className="absolute inset-x-6 bottom-[22%]">
        <p style={{ fontFamily: SERIF, fontSize: 24, lineHeight: 1.1 }}>Helena Prado</p>
        <p className="mt-1 text-[13px]" style={{ color: "#a9a8a1" }}>
          Membro fundadora
        </p>
      </GlareCard.Layer>

      <GlareCard.Layer depth={8} className="absolute inset-x-6 bottom-5 flex items-end justify-between text-[11px]" >
        <span style={{ color: "#a9a8a1" }}>Nº 0042</span>
        <span style={{ color: "#a9a8a1" }}>Desde 2019</span>
      </GlareCard.Layer>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-6 bottom-[16%] h-px"
        style={{ background: "rgb(255 255 255 / 0.12)" }}
      />
    </GlareCard>
  );
}
