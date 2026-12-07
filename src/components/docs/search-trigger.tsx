"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { requestFocus } from "./search-store";

/** Foca a busca visível (menu lateral ou catálogo); fora delas, vai ao catálogo e foca lá. */
function useOpenSearch() {
  const router = useRouter();
  return () => {
    for (const id of ["menu-search", "catalog-search"]) {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el && el.offsetParent !== null) {
        el.focus();
        el.select();
        return;
      }
    }
    requestFocus();
    router.push("/componentes");
  };
}

export function SearchTrigger() {
  const open = useOpenSearch();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Buscar componentes"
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
