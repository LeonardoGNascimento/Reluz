"use client";

import { useState } from "react";
import { AMBER } from "./shared";

export function CopyCommand({ command, className = "", bare = false }: { command: string; className?: string; bare?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [pre, rest] = [command.slice(0, command.indexOf("add") + 4), command.slice(command.indexOf("add") + 4)];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
    } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className={`flex items-center justify-between gap-4 font-mono text-[14px] md:text-[16px] ${bare ? "" : "rounded-[10px] border border-white/[0.09] bg-[#09090c] px-4 py-3 md:px-5"} ${className}`}>
      <p className="min-w-0 truncate text-[#f2eee6]">
        <span className="text-[#85817a]">$ </span>
        {pre}
        <span style={{ color: AMBER }}>{rest}</span>
      </p>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copiar ${command}`}
        className="shrink-0 rounded px-1.5 py-0.5 text-[12px] text-[#9b978e] transition-colors hover:text-[#f2eee6] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#ffd7a0]"
      >
        {copied ? "copiado" : "copiar"}
      </button>
    </div>
  );
}
