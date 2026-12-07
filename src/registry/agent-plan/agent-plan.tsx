"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

export type PlanItem = {
  /** Texto do item. */
  text: ReactNode;
  /** Nomes de arquivos tocados neste item, exibidos como etiquetas. */
  files?: string[];
};

export type PlanStep = {
  id: string;
  title: string;
  status: "pending" | "running" | "done" | "failed";
  /** Resumo curto à direita da linha (aparece em passos concluídos ou com falha). */
  meta?: ReactNode;
  items?: PlanItem[];
};

export type AgentPlanProps = {
  /** Título do plano. */
  title?: string;
  /** Linha pequena embaixo do título. */
  subtitle?: string;
  /** Os passos do plano, na ordem. */
  steps: PlanStep[];
  /** O plano ainda está sendo executado: título e passo atual brilham. */
  isStreaming?: boolean;
  /** Abre o passo em execução e fecha os outros. */
  followRunning?: boolean;
  className?: string;
  style?: CSSProperties;
};

const EASE = [0.16, 1, 0.3, 1] as const;

function Icon({ d, size, className, style }: { d: string; size: number; className?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className} style={style}>
      <path d={d} />
    </svg>
  );
}

function Chevron({ size, className }: { size: number; className?: string }) {
  return <Icon d="m6 9 6 6 6-6" size={size} className={className} />;
}

function StatusIcon({ status }: { status: PlanStep["status"] }) {
  if (status === "done")
    return (
      <svg width={17} height={17} viewBox="0 0 24 24" aria-hidden style={{ color: "var(--ap-done)" }}>
        <circle cx={12} cy={12} r={10} fill="currentColor" />
        <path d="m7.6 12.3 3 3 5.8-6" fill="none" stroke="var(--ap-surface)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (status === "failed")
    return (
      <svg width={17} height={17} viewBox="0 0 24 24" aria-hidden style={{ color: "var(--ap-fail)" }}>
        <circle cx={12} cy={12} r={10} fill="currentColor" />
        <path d="m8.8 8.8 6.4 6.4m0-6.4-6.4 6.4" fill="none" stroke="var(--ap-surface)" strokeWidth={2} strokeLinecap="round" />
      </svg>
    );
  if (status === "running")
    return (
      <svg width={17} height={17} viewBox="0 0 24 24" fill="none" aria-hidden className="motion-safe:animate-spin" style={{ color: "var(--ap-work)" }}>
        <circle cx={12} cy={12} r={9.5} stroke="currentColor" strokeOpacity={0.28} strokeWidth={2.2} />
        <path d="M21.5 12A9.5 9.5 0 0 0 12 2.5" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />
      </svg>
    );
  return (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" aria-hidden className="opacity-60" style={{ color: "var(--ap-ink-3)" }}>
      <circle cx={12} cy={12} r={9.5} stroke="currentColor" strokeWidth={2.2} />
    </svg>
  );
}

function FileChip({ name }: { name: string }) {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-[8px] border border-(--ap-line) bg-(--ap-surface) px-1.5 font-mono text-[11.5px] text-(--ap-ink)">
      <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-(--ap-ink-3)">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="m10.5 12.5-2 2 2 2m3-4 2 2-2 2" />
      </svg>
      {name}
    </span>
  );
}

/** Texto com um brilho que corre da direita para a esquerda. */
function Shimmer({ on, hi, spread, children }: { on: boolean; hi: string; spread: number; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <span className="reluz-ap-shimmer" style={{ ["--ap-sh-hi" as string]: hi, ["--ap-sh-spread" as string]: `${spread}px` }}>
      {children}
    </span>
  );
}

export function AgentPlan({ title, subtitle, steps, isStreaming = false, followRunning = true, className, style }: AgentPlanProps) {
  const reduce = useReducedMotion();
  const uid = useId();
  const [panelOpen, setPanelOpen] = useState(true);
  // Aberturas manuais, válidas enquanto o passo em foco não muda.
  const [manual, setManual] = useState<{ focus: string | null; open: Record<string, boolean> }>({ focus: null, open: {} });

  const total = steps.length;
  const done = steps.filter((s) => s.status === "done").length;
  const running = steps.find((s) => s.status === "running");
  const lastStarted = [...steps].reverse().find((s) => s.status !== "pending");
  const focusId = (running ?? lastStarted)?.id ?? null;
  const finished = total > 0 && done === total;
  const overrides = manual.focus === focusId ? manual.open : {};

  const isOpen = (s: PlanStep) => {
    if (s.status === "pending" || !s.items?.length) return false;
    if (s.id in overrides) return overrides[s.id];
    return followRunning ? s.id === focusId : s.status === "running";
  };

  const toggle = (s: PlanStep) =>
    setManual({ focus: focusId, open: { ...overrides, [s.id]: !isOpen(s) } });

  const dur = reduce ? 0 : 0.4;
  const shimmerOn = isStreaming && !reduce;

  return (
    <div
      className={[
        "w-full rounded-[24px] border border-(--ap-line) bg-(--ap-surface) text-(--ap-ink) shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-28px_rgb(0_0_0/0.2)]",
        "[--ap-surface:#fff] [--ap-sunk:#efeff1] [--ap-line:#00000014] [--ap-line-2:#00000024] [--ap-ink:#1d1d1f] [--ap-ink-2:#515154] [--ap-ink-3:#86868b] [--ap-done:#7fa08f] [--ap-work:#7d8fa8] [--ap-fail:#c27a72]",
        "dark:shadow-[0_1px_2px_rgb(0_0_0/0.4),0_24px_48px_-28px_rgb(0_0_0/0.7)] dark:[--ap-surface:#1d1d20] dark:[--ap-sunk:#141416] dark:[--ap-line:#ffffff14] dark:[--ap-line-2:#ffffff26] dark:[--ap-ink:#f2f2f4] dark:[--ap-ink-2:#b4b4ba] dark:[--ap-ink-3:#7e7e86] dark:[--ap-done:#86ab98] dark:[--ap-work:#8fa3bd] dark:[--ap-fail:#d28b83]",
        className ?? "",
      ].join(" ")}
      style={style}
    >
      <div className="flex items-start gap-3 p-4 pb-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-[12px] border border-(--ap-line) bg-(--ap-sunk) text-(--ap-ink-2)">
          <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m3.5 6 1.5 1.5L8 4.5m-4.5 8 1.5 1.5 3-3m-4.5 8 1.5 1.5 3-3M12 6h9M12 12h9M12 18h9" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          {title != null && (
            <h3 className="text-[15px] leading-tight font-semibold tracking-[-0.01em]">
              <Shimmer on={shimmerOn} hi="var(--ap-ink)" spread={62}>{title}</Shimmer>
            </h3>
          )}
          {subtitle != null && (
            <p className="mt-1 text-[13px] leading-snug text-(--ap-ink-3) [text-wrap:balance]">
              <Shimmer on={shimmerOn} hi="var(--ap-ink-2)" spread={58}>{subtitle}</Shimmer>
            </p>
          )}
        </div>
        <button
          type="button"
          aria-expanded={panelOpen}
          aria-controls={`${uid}-panel`}
          aria-label={panelOpen ? "Recolher plano" : "Expandir plano"}
          onClick={() => setPanelOpen((v) => !v)}
          className="grid size-8 shrink-0 place-items-center rounded-full text-(--ap-ink-3) outline-none transition-colors hover:bg-(--ap-ink)/[0.06] hover:text-(--ap-ink) focus-visible:ring-2 focus-visible:ring-(--ap-ink)/40"
        >
          <Chevron size={15} className={`transition-transform duration-300 ${panelOpen ? "rotate-180" : ""}`} />
        </button>
      </div>

      <div className="flex items-center gap-3 px-4 pb-3">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-label="Progresso do plano"
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-(--ap-ink)/[0.07]"
        >
          <motion.div
            className="h-full rounded-full"
            initial={false}
            animate={{ width: `${total ? (done / total) * 100 : 0}%`, backgroundColor: finished ? "var(--ap-done)" : "var(--ap-ink)" }}
            transition={{ duration: reduce ? 0 : 0.55, ease: EASE }}
          />
        </div>
        <span className="shrink-0 text-[12px] font-semibold text-(--ap-ink-3) tabular-nums">
          {done} de {total}
        </span>
      </div>

      <AnimatePresence initial={false}>
        {panelOpen && (
          <motion.div
            id={`${uid}-panel`}
            key="panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: dur, ease: EASE }}
            className="overflow-hidden"
          >
            <ol className="mx-2 mb-2 rounded-[18px] border border-(--ap-line) bg-(--ap-sunk) p-1.5">
              {steps.map((s, i) => {
                const open = isOpen(s);
                const expandable = s.status !== "pending" && !!s.items?.length;
                const active = open && s.status === "running";
                const showMeta = s.meta != null && (s.status === "done" || s.status === "failed");
                return (
                  <li
                    key={s.id}
                    className={`rounded-[14px] transition-[background-color,box-shadow] duration-300 ${active ? "bg-(--ap-surface) shadow-[0_0_0_1px_var(--ap-line)]" : ""}`}
                  >
                    <button
                      type="button"
                      disabled={!expandable}
                      aria-expanded={expandable ? open : undefined}
                      aria-controls={expandable ? `${uid}-s${s.id}` : undefined}
                      onClick={() => toggle(s)}
                      className="flex w-full items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left outline-none transition-colors focus-visible:bg-(--ap-ink)/[0.05] enabled:hover:bg-(--ap-ink)/[0.04] disabled:cursor-default"
                    >
                      <StatusIcon status={s.status} />
                      <span className={`min-w-0 flex-1 truncate text-[13.5px] ${s.status === "pending" ? "text-(--ap-ink-3)" : "font-medium text-(--ap-ink)"}`}>
                        <span className="mr-1.5 font-mono text-[11.5px] font-normal text-(--ap-ink-3)">{String(i + 1).padStart(2, "0")}</span>
                        <Shimmer on={shimmerOn && s.status === "running"} hi="var(--ap-ink)" spread={41}>{s.title}</Shimmer>
                      </span>
                      {showMeta && (
                        <span className="shrink-0 font-mono text-[11.5px] tabular-nums" style={{ color: s.status === "failed" ? "var(--ap-fail)" : "var(--ap-done)" }}>
                          {s.meta}
                        </span>
                      )}
                      {expandable ? (
                        <Chevron size={12} className={`shrink-0 text-(--ap-ink-3) transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                      ) : (
                        <span className="w-3 shrink-0" />
                      )}
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          id={`${uid}-s${s.id}`}
                          key="items"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: dur, ease: EASE }}
                          className="overflow-hidden"
                        >
                          <ul className="mr-2 mb-2 ml-[19px] space-y-1.5 border-l-2 border-(--ap-line-2) pt-0.5 pl-4">
                            {s.items!.map((it, k) => (
                              <motion.li
                                key={k}
                                initial={reduce ? false : { opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, ease: EASE, delay: reduce ? 0 : 0.5 + k * 0.3 }}
                                className="flex flex-wrap items-center gap-1.5 text-[13px] leading-snug text-(--ap-ink-2)"
                              >
                                <span>{it.text}</span>
                                {it.files?.map((f) => <FileChip key={f} name={f} />)}
                              </motion.li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
      <style>{`.reluz-ap-shimmer{display:inline-block;color:transparent;-webkit-background-clip:text;background-clip:text;background-image:linear-gradient(90deg,transparent calc(50% - var(--ap-sh-spread)),var(--ap-sh-hi),transparent calc(50% + var(--ap-sh-spread))),linear-gradient(var(--ap-ink-3),var(--ap-ink-3));background-size:250% 100%,auto;background-repeat:no-repeat,padding-box;animation:reluz-ap-sh 1.8s linear infinite}@keyframes reluz-ap-sh{from{background-position:100% center,0 0}to{background-position:0% center,0 0}}`}</style>
    </div>
  );
}
