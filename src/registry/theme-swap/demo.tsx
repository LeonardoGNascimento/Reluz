"use client";

import { useRef, useState } from "react";
import { ThemeSwap, type ThemeName, type ThemeSwapProps, type ThemeSwapVariant } from "./theme-swap";

const VARIANTS: { id: ThemeSwapVariant; label: string; text: string }[] = [
  { id: "circle", label: "Círculo", text: "O tema novo abre como um círculo a partir do botão." },
  { id: "liquid", label: "Líquido", text: "O tema novo sobe como líquido, ondulando, e cobre a página." },
  { id: "eclipse", label: "Eclipse", text: "Um disco do tema novo cruza a página e se abre sobre o antigo, que escurece." },
  { id: "curtain", label: "Cortina", text: "O tema novo se abre do centro para as bordas, como uma cortina." },
  { id: "ink", label: "Nanquim", text: "O tema novo escorre como tinta, em dedos que avançam e se fundem." },
  { id: "pixel", label: "Pixel", text: "O tema novo aparece em blocos que crescem a partir do botão." },
];

const CSS = `
.lts-panel{--lts-bg:#fbfbfa;--lts-fg:#0b0b0c;--lts-line:rgba(0,0,0,.06);background-color:var(--lts-bg);color:var(--lts-fg);
background-image:linear-gradient(var(--lts-line) 1px,transparent 1px),linear-gradient(90deg,var(--lts-line) 1px,transparent 1px);background-size:56px 56px;background-position:center;container-type:size}
@container (max-height:340px){.lts-cap{display:none}.lts-wrap{gap:16px!important}}
@container (max-width:400px){.lts-chips{gap:8px 5px!important}.lts-lbl{font-size:10px!important}}
.lts-panel[data-theme=dark]{--lts-bg:#0f0f11;--lts-fg:#f5f5f7;--lts-line:rgba(255,255,255,.06)}
`;

export function Demo({ variant = "liquid", size = 56, duration }: Partial<ThemeSwapProps>) {
  const panel = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<ThemeName>("light");
  const active = variant;
  const info = VARIANTS.find((v) => v.id === active) ?? VARIANTS[1];
  const dur = duration && duration > 0 ? duration : undefined;
  return (
    <>
      <style>{CSS}</style>
      <div
        ref={panel}
        data-theme="light"
        className="lts-panel"
        style={{ position: "relative", width: "100%", height: "100%", minHeight: 250, overflow: "hidden", borderRadius: 12, display: "grid", placeItems: "center", padding: "20px 6px", textAlign: "center" }}
      >
        <div className="lts-wrap" style={{ display: "grid", justifyItems: "center", gap: 26 }}>
          <div style={{ display: "grid", justifyItems: "center", gap: 12 }}>
            <ThemeSwap variant={active} size={size} duration={dur} theme={theme} scope={panel} onThemeChange={setTheme} />
            <b style={{ fontSize: 16, letterSpacing: "-0.01em" }}>{info.label}</b>
            <span className="lts-cap" style={{ maxWidth: 280, fontSize: 13, lineHeight: 1.5, opacity: 0.6 }}>{info.text}</span>
          </div>
          <div className="lts-chips" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "14px 18px" }}>
            {VARIANTS.map((v) => (
              <div key={v.id} style={{ display: "grid", justifyItems: "center", gap: 6 }}>
                <ThemeSwap variant={v.id} size={36} duration={dur} theme={theme} scope={panel} onThemeChange={setTheme} />
                <span className="lts-lbl" style={{ fontSize: 11, fontWeight: 600, opacity: v.id === active ? 1 : 0.45 }}>{v.label}</span>
                <span style={{ width: 4, height: 4, borderRadius: 2, background: "currentColor", opacity: v.id === active ? 1 : 0 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
