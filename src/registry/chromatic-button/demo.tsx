"use client";

import { ChromaticButton, type ChromaticButtonProps } from "./chromatic-button";

export type ChromaticDemoProps = ChromaticButtonProps & {
  /** Composição de exemplo: barra de mensagem, botão com texto ou botões de ícone. */
  example?: "message" | "button" | "icons";
};

const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Estágio de exemplo; o botão em si é o `ChromaticButton`. */
export function Demo({ example = "message", className, children, ...props }: ChromaticDemoProps) {
  const stage = `grid h-full w-full place-items-center overflow-hidden bg-white dark:bg-black ${className ?? ""}`;

  if (example === "button") {
    return (
      <div className={stage}>
        <ChromaticButton {...props}>{children}</ChromaticButton>
      </div>
    );
  }

  if (example === "icons") {
    // ícones desenhados no estilo do Lucide (ISC, https://lucide.dev)
    const icons = [
      { label: "Curtir", phase: 8, d: <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /> },
      { label: "Reproduzir", phase: 91, d: <path d="M6 3l14 9-14 9z" /> },
      { label: "Baixar", phase: 54, d: <path d="M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5" /> },
    ];
    return (
      <div className={stage}>
        <div className="flex items-center gap-[18px]">
          {icons.map((i) => (
            <ChromaticButton
              key={i.label}
              {...props}
              phase={(props.phase ?? 0) + i.phase}
              borderRadius={22}
              aria-label={i.label}
              style={{ minWidth: 64, width: 64, height: 64, minHeight: 64, padding: 0 }}
            >
              <svg viewBox="0 0 24 24" width={24} height={24} strokeWidth={1.7} aria-hidden {...stroke}>
                {i.d}
              </svg>
            </ChromaticButton>
          ))}
        </div>
      </div>
    );
  }

  // barra de mensagem: a pílula é maior que o palco e fica cortada à esquerda
  return (
    <div className={stage}>
      <div className="relative w-full overflow-hidden [aspect-ratio:566/260] [container-type:inline-size]">
        <div
          className="absolute flex items-center justify-end rounded-full border border-[#dedede] bg-[#f1f1f1] text-[#666] dark:border-[#2b2b2b] dark:bg-[#1c1c1c] dark:text-[#b5b5b5]"
          style={{
            boxSizing: "border-box",
            top: "13.7809cqw",
            left: "calc(-49.1343cqw + 1px)",
            width: "118.322cqw",
            height: "18.3746cqw",
            padding: "2.4735cqw 2.82686cqw",
            gap: "6.18375cqw",
          }}
        >
          {/* microfone no estilo do Lucide (ISC, https://lucide.dev) */}
          <svg
            viewBox="0 0 24 24"
            strokeWidth={1.8}
            aria-hidden
            style={{ flex: "0 0 auto", width: "5.65371cqw", height: "5.65371cqw" }}
            {...stroke}
          >
            <path d="M12 19v3" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <rect x="9" y="2" width="6" height="13" rx="3" />
          </svg>
          <ChromaticButton
            {...props}
            aria-label="Enviar mensagem"
            style={{ flex: "0 0 auto", width: "12.7208cqw", height: "12.7208cqw", minWidth: 0, minHeight: 0, padding: 0 }}
          >
            <svg viewBox="0 0 24 24" aria-hidden style={{ width: "6.71378cqw", height: "6.71378cqw" }}>
              <path d="M12 20V4m-7 7 7-7 7 7" strokeWidth={1.7} {...stroke} />
            </svg>
          </ChromaticButton>
        </div>
      </div>
    </div>
  );
}
