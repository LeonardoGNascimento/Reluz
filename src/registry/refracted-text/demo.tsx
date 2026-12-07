"use client";

import { RefractedText, type RefractedTextProps } from "./refracted-text";

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Orbitron:wght@400..900&display=swap";

/** Superfície própria (o tema do vidro não depende do site) e a fonte quadrada da prévia, carregada só aqui. */
export function Demo(props: RefractedTextProps) {
  const theme = props.theme ?? "dark";
  const background = theme === "dark" ? "#050505" : theme === "light" ? "#ffffff" : "transparent";
  return (
    <div className="w-full rounded-lg p-6 sm:p-10" style={{ background }}>
      <link rel="stylesheet" href={FONT_HREF} precedence="default" />
      <RefractedText {...props} />
    </div>
  );
}
