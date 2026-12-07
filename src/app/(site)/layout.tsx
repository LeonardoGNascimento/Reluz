import { Fraunces } from "next/font/google";
import type { ReactNode } from "react";
import { ForceDark } from "./_lp/force-dark";

const display = Fraunces({
  variable: "--font-lp-display",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

/*
 * Escuro forçado na página inicial: a direção é "luz no escuro", e a luz só existe sobre o preto.
 * O :has sobe até o <html> para o cabeçalho global e as listas em portal acompanharem, sem tocar no layout raiz.
 * O botão de tema do cabeçalho some aqui, porque não teria efeito.
 */
const force = `
html:has(.lp){--bg:#050507;--fg:#f2eee6;--muted:#9b978e;--faint:#85817a;--border:#1b1b1e;--panel:#0a0a0d;--subtle:#131316;color-scheme:dark;
--reluz-bg:#111113;--reluz-fg:#ececee;--reluz-muted:#9a9aa3;--reluz-subtle:#1c1c1f;--reluz-border:#2a2a2e;--reluz-ring:#ffd7a0;--reluz-accent:#ececee;--reluz-accent-fg:#111113;--reluz-danger:#f87171;--reluz-success:#4ade80;--reluz-warning:#fbbf24;--reluz-overlay:rgb(0 0 0 / 0.6);--reluz-shadow:0 1px 2px rgb(0 0 0 / 0.3);--reluz-shadow-lg:0 12px 32px -8px rgb(0 0 0 / 0.6),0 2px 6px rgb(0 0 0 / 0.3)}
html:has(.lp) body{background:#050507}
html:has(.lp) header button[aria-label="Trocar tema"]{display:none}
.lp .shiki,.lp .shiki span{color:var(--shiki-dark)!important;background:transparent!important}
.lp ::selection{background:#ffd7a0;color:#050507}
`;

const dark = `document.documentElement.classList.add("dark")`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className={`lp ${display.variable}`} style={{ background: "#050507", color: "#f2eee6" }}>
      <style dangerouslySetInnerHTML={{ __html: force }} />
      <script dangerouslySetInnerHTML={{ __html: dark }} />
      <ForceDark />
      {children}
    </div>
  );
}
