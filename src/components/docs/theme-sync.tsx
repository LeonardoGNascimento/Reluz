"use client";

import { useLayoutEffect } from "react";

/** Reaplica o tema salvo ao entrar na documentação (escuro por padrão; só vira papel se a pessoa escolheu). */
export function ThemeSync() {
  useLayoutEffect(() => {
    let light = false;
    try {
      light = localStorage.getItem("reluz-theme") === "light";
    } catch {}
    document.documentElement.classList.toggle("dark", !light);
  }, []);
  return null;
}
