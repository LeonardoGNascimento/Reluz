"use client";

import { useState } from "react";

/** Botão de copiar em texto mono, como nas janelas de terminal da página inicial. */
export function CopyButton({ text, label = "copiar" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    setDone(true);
    setTimeout(() => setDone(false), 1500);
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={done ? "Copiado" : label}
      className="rounded px-1.5 py-0.5 font-mono text-[12px] text-muted transition-colors hover:text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
    >
      {done ? "copiado" : label}
    </button>
  );
}
