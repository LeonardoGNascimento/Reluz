"use client";

import { TextTrailCursor, type TextTrailCursorProps } from "./text-trail-cursor";

export function Demo(props: TextTrailCursorProps) {
  return (
    <TextTrailCursor
      {...props}
      className={["text-fg", props.className].filter(Boolean).join(" ")}
      style={{ containerType: "inline-size", ...props.style }}
    >
      <div
        className="absolute inset-0 grid place-items-center px-6 text-center select-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, color-mix(in srgb, currentColor 7%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, currentColor 7%, transparent) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <div>
          <h2 className="text-[clamp(1.6rem,6.2cqw,3.4rem)] leading-[1.05] font-black tracking-tight uppercase">
            Texto cinético
            <br />
            Mola elástica
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[clamp(0.8rem,1.9cqw,1rem)] leading-relaxed font-medium text-muted">
            Mova o cursor pelo palco e veja os caracteres seguirem com física de mola.
          </p>
        </div>
      </div>
    </TextTrailCursor>
  );
}
