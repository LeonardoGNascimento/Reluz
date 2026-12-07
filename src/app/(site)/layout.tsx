import { Fraunces } from "next/font/google";
import type { ReactNode } from "react";
import { LpScope } from "./_lp/lp-scope";

const display = Fraunces({
  variable: "--font-lp-display",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

/*
 * A página inicial segue o tema do site (.dark no <html>, posto pelo layout raiz). O atributo data-lp no <html> (posto pelo
 * LpScope e tirado ao sair) escopa os tokens da LP e faz o cabeçalho global e as listas em portal acompanharem.
 * Não usar html:has(.lp): o Next 16 guarda a LP escondida no DOM depois de navegar, e o :has continuaria valendo.
 *
 * Duas versões de cada token: html[data-lp] é o papel (claro); html[data-lp].dark é "luz no escuro" (idêntico ao de antes).
 * Os tokens do site (--bg, --fg, --muted, --faint, --border, --panel, --subtle, --accent) vêm do globals.css no claro.
 */
const css = `
html[data-lp]{--faint:#6c655a;
--lp-head:#1b1915;--lp-line:#ddd5c3;--lp-line-soft:#e6dfcf;--lp-term:var(--panel);--lp-chip:rgb(27 25 21 / 0.08);
--reluz-bg:#fbf8f0;--reluz-fg:#1b1915;--reluz-muted:#5f594d;--reluz-subtle:#ece5d4;--reluz-border:#d3c9b3;--reluz-ring:#8a4f00;--reluz-accent:#1b1915;--reluz-accent-fg:#f4efe4;--reluz-danger:#b42318;--reluz-success:#2f7a3d;--reluz-warning:#9a5b00;--reluz-overlay:rgb(27 25 21 / 0.4);--reluz-shadow:0 1px 2px rgb(60 40 10 / 0.08);--reluz-shadow-lg:0 12px 32px -8px rgb(60 40 10 / 0.22),0 2px 6px rgb(60 40 10 / 0.08)}
html[data-lp].dark{--bg:#050507;--fg:#f2eee6;--muted:#9b978e;--faint:#85817a;--border:#1b1b1e;--panel:#0a0a0d;--subtle:#131316;
--lp-head:#f6f1e7;--lp-line:rgb(255 255 255 / 0.09);--lp-line-soft:rgb(255 255 255 / 0.06);--lp-term:#09090c;--lp-chip:rgb(255 255 255 / 0.1);
--reluz-bg:#111113;--reluz-fg:#ececee;--reluz-muted:#9a9aa3;--reluz-subtle:#1c1c1f;--reluz-border:#2a2a2e;--reluz-ring:#ffd7a0;--reluz-accent:#ececee;--reluz-accent-fg:#111113;--reluz-danger:#f87171;--reluz-success:#4ade80;--reluz-warning:#fbbf24;--reluz-overlay:rgb(0 0 0 / 0.6);--reluz-shadow:0 1px 2px rgb(0 0 0 / 0.3);--reluz-shadow-lg:0 12px 32px -8px rgb(0 0 0 / 0.6),0 2px 6px rgb(0 0 0 / 0.3)}
html:not(.dark) .lp .shiki span[style*="#D73A49" i]{color:#c0272f!important}
html:not(.dark) .lp .shiki span[style*="#E36209" i]{color:#a83a00!important}
html:not(.dark) .lp .shiki span[style*="#6A737D" i]{color:#5c6570!important}
html.dark .lp .shiki,html.dark .lp .shiki span{color:var(--shiki-dark)!important;background:transparent!important}
.lp ::selection{background:var(--accent);color:var(--bg)}
`;

const scope = `document.documentElement.dataset.lp=""`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className={`lp ${display.variable}`} style={{ background: "var(--bg)", color: "var(--fg)" }}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <script dangerouslySetInnerHTML={{ __html: scope }} />
      <LpScope />
      {children}
    </div>
  );
}
