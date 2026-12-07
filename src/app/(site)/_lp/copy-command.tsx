"use client";

import { useState } from "react";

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
    <div className={`flex items-center justify-between gap-4 font-mono text-[14px] md:text-[16px] ${bare ? "" : "rounded-[10px] border border-[color:var(--lp-line)] bg-[var(--lp-term)] px-4 py-3 md:px-5"} ${className}`}>
      <p className="min-w-0 truncate text-fg">
        <span className="text-faint">$ </span>
        {pre}
        <span className="text-accent">{rest}</span>
      </p>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copiar ${command}`}
        className="shrink-0 rounded px-1.5 py-0.5 text-[12px] text-muted transition-colors hover:text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
      >
        {copied ? "copiado" : "copiar"}
      </button>
    </div>
  );
}
