"use client";

import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");

/** Acompanha a classe .dark do <html> ao vivo. No servidor assume escuro, que é o padrão do site. */
export function useDark() {
  return useSyncExternalStore(subscribe, isDark, () => true);
}

/** Âmbar do tema: luz no escuro, o accent do papel no claro (contraste AA sobre #f4efe4). */
export const AMBER_DARK = "#ffd7a0";
export const AMBER_LIGHT = "#8a4f00";
export function useAmber() {
  return useDark() ? AMBER_DARK : AMBER_LIGHT;
}
