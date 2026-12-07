"use client";

import { useLayoutEffect } from "react";

/** Mantém a classe .dark no <html> enquanto a página inicial está aberta e devolve o estado ao sair. */
export function ForceDark() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const had = root.classList.contains("dark");
    root.classList.add("dark");
    return () => {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem("reluz-theme");
      } catch {}
      const wants = saved === "dark" || (!saved && matchMedia("(prefers-color-scheme: dark)").matches);
      if (!had && !wants) root.classList.remove("dark");
    };
  }, []);
  return null;
}
