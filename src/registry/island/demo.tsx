"use client";

import { useState } from "react";
import { Island, IslandCard, IslandDot, type IslandProps } from "./island";

const TONE_COLOR = {
  none: "#8e8e93",
  done: "#7fa08f",
  ask: "#c2a06e",
} as const;

const btn =
  "h-8 cursor-pointer rounded-full bg-[#202023] px-3.5 text-[13px] font-semibold text-[#f5f5f7] transition-[background-color,transform] duration-300 hover:bg-[#2c2c30] active:scale-95";

export function Demo({
  open: openProp = false,
  tone = "ask",
  ...rest
}: IslandProps) {
  const [open, setOpen] = useState(openProp);
  const [prev, setPrev] = useState(openProp);
  if (prev !== openProp) {
    setPrev(openProp);
    setOpen(openProp);
  }
  const color = TONE_COLOR[tone];
  const text =
    tone === "done"
      ? "terminou"
      : tone === "ask"
        ? "quer executar um comando"
        : "trabalhando";

  return (
    <Island
      {...rest}
      open={open}
      tone={tone}
      onToggle={() => setOpen((o) => !o)}
      lead={<IslandDot color={color} ping={tone === "ask"} />}
      compact={
        <>
          <b>Assistente</b> ·{" "}
          {tone === "done"
            ? "pronto"
            : tone === "ask"
              ? "espera você"
              : "trabalhando"}
        </>
      }
    >
      <IslandCard>
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <i
            className="size-2 shrink-0 rounded-full"
            style={{ background: color }}
          />
          fix-login
          <span className="truncate font-normal text-[#8e8e93]">{text}</span>
        </div>
        <div className="mt-2.5 overflow-x-auto rounded-xl bg-[#050506] px-3 py-2 font-mono text-[12.5px] whitespace-nowrap text-[#f5f5f7]/90">
          <span className="text-[#8e8e93]">$ </span>npm install zod@3.23 --save
        </div>
        <div className="mt-3 flex justify-end gap-1.5">
          <button type="button" className={btn} onClick={() => setOpen(false)}>
            Negar
          </button>
          <button type="button" className={btn} onClick={() => setOpen(false)}>
            Sempre
          </button>
          <button
            type="button"
            className={`${btn} !bg-[#f4f1ea] !text-[#141414] shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]`}
            onClick={() => setOpen(false)}
          >
            Permitir
          </button>
        </div>
      </IslandCard>
    </Island>
  );
}
