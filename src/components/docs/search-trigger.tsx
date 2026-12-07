"use client";

import { openPalette } from "./command-palette";

/** Botão do cabeçalho: abre o modal de comandos (o mesmo do ⌘K). */
export function SearchTrigger() {
  return (
    <button
      type="button"
      onClick={openPalette}
      aria-label="Buscar componentes"
      aria-haspopup="dialog"
      className="flex h-8 items-center gap-2 rounded-md border border-border px-2.5 text-left text-[13px] text-faint transition-colors hover:text-muted focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent sm:w-56"
    >
      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="7" cy="7" r="4.5" />
        <path d="m10.5 10.5 3 3" strokeLinecap="round" />
      </svg>
      <span className="hidden sm:inline">Buscar componentes</span>
      <kbd className="ml-auto hidden font-mono text-[11px] text-faint sm:inline">⌘K</kbd>
    </button>
  );
}
