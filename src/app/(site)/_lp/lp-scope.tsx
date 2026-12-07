"use client";

import { useLayoutEffect } from "react";

/**
 * Marca o <html> com data-lp enquanto a página inicial está aberta e tira ao sair. O tema em si (.dark) é do site:
 * esta página só acompanha. O atributo existe para os tokens da LP e para o cabeçalho global.
 */
export function LpScope() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.lp = "";
    return () => {
      delete root.dataset.lp;
    };
  }, []);
  return null;
}
