"use client";

import { ThemeSwap, type ThemeName } from "@/registry/theme-swap/theme-swap";

/** Troca de tema do site: o próprio componente theme-swap da reluz (revelação em círculo a partir do botão). */
function apply(theme: ThemeName) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

function save(theme: ThemeName) {
  try {
    localStorage.setItem("reluz-theme", theme);
  } catch {}
}

export function ThemeToggle() {
  return <ThemeSwap variant="circle" size={32} apply={apply} onThemeChange={save} />;
}
