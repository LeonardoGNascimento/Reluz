"use client";

import { useRef, useSyncExternalStore, type CSSProperties } from "react";
import { LaserFlow, type LaserFlowProps } from "./laser-flow";

type DemoProps = Omit<LaserFlowProps, "theme" | "surfaceRef"> & { theme?: "auto" | "dark" | "light" };

const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");

const TASKS = [
  { t: "Revisar o fluxo de cadastro", id: "TAR-142", who: "LI", state: "open" },
  { t: "Sincronizar rascunhos entre aparelhos", id: "TAR-139", who: "BE", state: "open" },
  { t: "Auditar os tokens de cor", id: "TAR-131", who: "NI", state: "dashed" },
  { t: "Lançar os atalhos de teclado", id: "TAR-127", who: "RA", state: "done" },
  { t: "Busca mais rápida em projetos grandes", id: "TAR-120", who: "LI", state: "open" },
];

const SIDE = ["Caixa de entrada", "Minhas tarefas", "Agentes", "Ajustes"];

function NavIcon({ i }: { i: number }) {
  const common = { width: 14, height: 14, viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
  if (i === 0) return <svg {...common}><path d="M1.8 4.2h3.2l1 1.2h6.2v5.6H1.8z" /></svg>;
  if (i === 1) return <svg {...common}><path d="M2.6 7.4l3 3 5.8-6.2" strokeWidth="1.5" /></svg>;
  if (i === 2) return <svg {...common}><path d="M6 2.2l1.1 3 3 1.1-3 1.1L6 10.4 4.9 7.4l-3-1.1 3-1.1zM11 9.6v2.4M9.8 10.8h2.4" /></svg>;
  return <svg {...common}><circle cx="7" cy="7" r="2" /><path d="M7 1.8v1.6M7 10.6v1.6M1.8 7h1.6M10.6 7h1.6M3.3 3.3l1.1 1.1M9.6 9.6l1.1 1.1M3.3 10.7l1.1-1.1M9.6 4.4l1.1-1.1" /></svg>;
}

function Status({ state }: { state: string }) {
  if (state === "done")
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        <circle cx="7" cy="7" r="6.5" fill="currentColor" opacity="0.55" />
        <path d="M4.2 7.2l1.9 1.9 3.7-3.9" fill="none" stroke="var(--lf-win)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <circle cx="7" cy="7" r="5.8" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.5" strokeDasharray={state === "dashed" ? "1.6 2" : undefined} />
    </svg>
  );
}

/** Prévia: uma janela de tarefas onde o feixe pousa. Com `surfaceLevel` menor que 1 a janela some e o feixe pousa no chão. */
export function Demo({ theme = "auto", ...props }: DemoProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dark = useSyncExternalStore(subscribe, isDark, () => true);
  const resolved = theme === "auto" ? (dark ? "dark" : "light") : theme;
  const d = resolved === "dark";
  const showWindow = (props.surfaceLevel ?? 1) >= 1;
  const bp = props.beamPosition ?? 0.6;
  const left = Math.max(4, Math.round((bp - 0.56) * 100));

  const win: CSSProperties = {
    left: `${left}%`,
    right: `${100 - left - 72}%`,
    top: "55%",
    bottom: -24,
    ["--lf-win" as string]: d ? "#101012" : "#ffffff",
    background: "var(--lf-win)",
    color: d ? "#f2f2f4" : "#16161a",
    border: `1px solid ${d ? "rgb(255 255 255 / 0.1)" : "rgb(0 0 0 / 0.08)"}`,
    borderRadius: 14,
  };
  const dim = d ? "rgb(255 255 255 / 0.45)" : "rgb(0 0 0 / 0.45)";
  const line = d ? "rgb(255 255 255 / 0.09)" : "rgb(0 0 0 / 0.08)";

  return (
    <LaserFlow {...props} theme={resolved} surfaceRef={showWindow ? surfaceRef : undefined} className="h-full w-full">
      {showWindow ? (
        <div
          ref={surfaceRef}
          aria-hidden
          className="pointer-events-none absolute flex select-none flex-col overflow-hidden"
          style={win}
        >
          <div className="relative flex shrink-0 items-center gap-[7px] px-3" style={{ height: 34, borderBottom: `1px solid ${line}` }}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-[11px] rounded-full" style={{ border: `1px solid ${line}`, background: d ? "rgb(255 255 255 / 0.06)" : "rgb(0 0 0 / 0.05)" }} />
            ))}
            <span className="absolute inset-x-0 text-center text-[12px] font-medium" style={{ color: dim }}>
              Tarefas
            </span>
          </div>
          <div className="flex min-h-0 flex-1">
            <div className="flex w-[150px] shrink-0 flex-col gap-0.5 p-2.5 max-sm:hidden" style={{ borderRight: `1px solid ${line}` }}>
              {SIDE.map((s, i) => (
                <span
                  key={s}
                  className="flex h-7 items-center gap-2 whitespace-nowrap rounded-[8px] px-2 text-[12px] font-medium"
                  style={{ color: i === 1 ? undefined : dim, background: i === 1 ? (d ? "rgb(255 255 255 / 0.07)" : "rgb(0 0 0 / 0.05)") : undefined }}
                >
                  <NavIcon i={i} />
                  {s}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1 p-4 pt-3.5">
              <div className="mb-2.5 flex items-baseline gap-2 text-[13px] font-semibold">
                Minhas tarefas <span className="text-[12px] font-normal" style={{ color: dim }}>5</span>
              </div>
              {TASKS.map((k) => (
                <div key={k.id} className="flex h-[34px] items-center gap-3 text-[12.5px]" style={{ borderTop: `1px solid ${line}` }}>
                  <Status state={k.state} />
                  <span className="min-w-0 flex-1 truncate">{k.t}</span>
                  <span className="text-[11px] tabular-nums max-sm:hidden" style={{ color: dim }}>{k.id}</span>
                  <span className="grid size-5 place-items-center rounded-full text-[8.5px] font-bold" style={{ background: d ? "rgb(255 255 255 / 0.1)" : "rgb(0 0 0 / 0.07)", color: dim }}>
                    {k.who}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </LaserFlow>
  );
}
