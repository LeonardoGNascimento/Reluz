"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type ToolState =
  | "input-streaming"
  | "approval-requested"
  | "running"
  | "output-available"
  | "output-error"
  | "output-denied";

export type ToolCallProps = {
  /** Nome técnico da ferramenta, em fonte mono sob o título. */
  tool: string;
  /** Título legível da ação. Sem ele, usa o nome da ferramenta. */
  title?: string;
  /** Estado da chamada. */
  state: ToolState;
  /** Entrada: objeto vira JSON realçado, string vira código. */
  input?: unknown;
  /** Saída: objeto vira JSON realçado, string vira código. */
  output?: unknown;
  /** Mensagem mostrada quando state é output-error. */
  error?: string;
  /** Texto de aviso na faixa de aprovação. */
  warning?: ReactNode;
  /** Duração mostrada depois de concluir (ex.: "1.8s"). */
  duration?: string;
  /** Ícone da ferramenta, no quadrado do cabeçalho. */
  icon?: ReactNode;
  /** Se o corpo começa aberto. */
  defaultOpen?: boolean;
  /** Chamado ao permitir (true) ou negar (false) uma chamada que pede aprovação. */
  onRespond?: (ok: boolean) => void;
  className?: string;
  style?: CSSProperties;
};

const EASE = [0.16, 1, 0.3, 1] as const;

const COLORS = {
  ask: "#c2a06e",
  done: "#7fa08f",
  think: "#9a93ad",
  sleep: "#8e8e93",
  err: "#c4776a",
};

type Meta = { label: string; color: string; icon: "spin" | "hourglass" | "check" | "warn" | "ban" };
const STATES: Record<ToolState, Meta> = {
  "input-streaming": { label: "preparando", color: COLORS.think, icon: "spin" },
  "approval-requested": { label: "espera você", color: COLORS.ask, icon: "hourglass" },
  running: { label: "rodando", color: COLORS.think, icon: "spin" },
  "output-available": { label: "concluída", color: COLORS.done, icon: "check" },
  "output-error": { label: "falhou", color: COLORS.err, icon: "warn" },
  "output-denied": { label: "negada", color: COLORS.sleep, icon: "ban" },
};

const PATHS = {
  spin: "M236,128a108,108,0,0,1-216,0c0-42.52,24.73-81.34,63-98.9A12,12,0,1,1,93,50.91C63.24,64.57,44,94.83,44,128a84,84,0,0,0,168,0c0-33.17-19.24-63.43-49-77.09A12,12,0,1,1,173,29.1C211.27,46.66,236,85.48,236,128Z",
  hourglass:
    "M200,75.64V40a16,16,0,0,0-16-16H72A16,16,0,0,0,56,40V76a16.08,16.08,0,0,0,6.41,12.8L114.67,128,62.4,167.2A16.07,16.07,0,0,0,56,180v36a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V180.36a16,16,0,0,0-6.36-12.77L141.26,128l52.38-39.59A16.05,16.05,0,0,0,200,75.64Z",
  check:
    "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z",
  warn: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-8,56a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm8,104a12,12,0,1,1,12-12A12,12,0,0,1,128,184Z",
  ban: "M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm84,108a83.6,83.6,0,0,1-16.75,50.28L77.72,60.75A84,84,0,0,1,212,128ZM44,128A83.6,83.6,0,0,1,60.75,77.72L178.28,195.25A84,84,0,0,1,44,128Z",
};

function Glyph({ d, size, spin }: { d: string; size: number; spin?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      className={spin ? "shrink-0 motion-safe:animate-[reluz-tc-spin_0.9s_linear_infinite]" : "shrink-0"}
    >
      <path d={d} />
    </svg>
  );
}

/** Ferramenta genérica (dois nós ligados), usada quando não vem `icon`. */
function DefaultIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6.5" cy="6" r="2.4" />
      <circle cx="6.5" cy="18" r="2.4" />
      <circle cx="17.5" cy="12" r="2.4" />
      <path d="M6.5 8.4v7.2M8.9 6.6c5 0 8.6 1.6 8.6 3" />
    </svg>
  );
}

/** Realça um texto JSON: chaves na cor da tinta, strings verdes, números dourados, literais lilás. */
function highlight(src: string): ReactNode[] {
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b/g;
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(src.slice(last, m.index));
    if (m[1] !== undefined) {
      if (m[2]) {
        out.push(
          <span key={k++} className="text-[#1d1d1f] dark:text-[#f5f5f7]">
            {m[1]}
          </span>,
          m[2],
        );
      } else {
        out.push(
          <span key={k++} style={{ color: COLORS.done }}>
            {m[1]}
          </span>,
        );
      }
    } else {
      out.push(
        <span key={k++} style={{ color: m[3] !== undefined ? COLORS.ask : COLORS.think }}>
          {m[0]}
        </span>,
      );
    }
    last = re.lastIndex;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

function Block({ label, value, cursor, tone }: { label: string; value: unknown; cursor?: boolean; tone?: string }) {
  const isText = typeof value === "string";
  const text = isText ? value : (JSON.stringify(value, null, 2) ?? "");
  return (
    <div>
      <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#86868b] dark:text-[#6e6e73]">{label}</p>
      <pre className="max-h-[240px] w-0 min-w-full overflow-auto rounded-[14px] border border-black/[0.08] bg-[#efeff1] px-3.5 py-2.5 font-mono text-[12.5px] leading-[1.6] text-[#515154] [scrollbar-width:thin] dark:border-white/[0.08] dark:bg-[#08080a] dark:text-[#a1a1a6]">
        <code style={tone ? { color: tone } : undefined}>{isText ? text : highlight(text)}</code>
        {cursor && (
          <span
            aria-hidden="true"
            className="ml-0.5 inline-block h-[1em] w-[7px] translate-y-[2px] bg-[#86868b] motion-safe:animate-[reluz-tc-pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite] dark:bg-[#6e6e73]"
          />
        )}
      </pre>
    </div>
  );
}

function Collapse({ show, reduce, children }: { show: boolean; reduce: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          key="c"
          initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={{ duration: reduce ? 0.12 : 0.4, ease: EASE }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ToolCall({
  tool,
  title,
  state,
  input,
  output,
  error,
  warning = "Esta ação altera dados e não dá para desfazer.",
  duration,
  icon,
  defaultOpen = true,
  onRespond,
  className,
  style,
}: ToolCallProps) {
  const reduce = !!useReducedMotion();
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  const meta = STATES[state];
  const live = state === "input-streaming" || state === "running";
  const asking = state === "approval-requested";
  const hasInput = input !== undefined && input !== "";
  const hasOutput = state === "output-available" && output !== undefined;
  const hasError = state === "output-error" && !!error;
  const borderColor = asking ? "color-mix(in srgb, #c2a06e 55%, transparent)" : undefined;

  return (
    <div
      className={["relative isolate w-full min-w-0 max-w-[628px] text-[#1d1d1f] dark:text-[#f5f5f7]", className ?? ""].join(" ")}
      style={style}
    >
      <style>{`
@keyframes reluz-tc-spin{to{transform:rotate(360deg)}}
@keyframes reluz-tc-pulse{50%{opacity:.5}}
@keyframes reluz-tc-shimmer{from{background-position:100% center,0 0}to{background-position:0% center,0 0}}
.reluz-tc-card{--tc-surface:#fff;--tc-line:#00000014;--tc-lit:#fff;box-shadow:0 0 0 1px rgb(0 0 0/.06),0 1px 2px rgb(0 0 0/.04),0 24px 48px -28px rgb(0 0 0/.2)}
.dark .reluz-tc-card,[data-theme="dark"] .reluz-tc-card{--tc-surface:#141416;--tc-line:#ffffff14;--tc-lit:#ffffff38;box-shadow:0 0 0 1px #ffffff12,inset 0 1px 0 #ffffff0a,0 30px 60px -30px #000000e6}
.reluz-tc-shimmer{display:inline-block;color:transparent;-webkit-background-clip:text;background-clip:text;
background-image:linear-gradient(90deg,transparent calc(50% - 60px),var(--tc-hi),transparent calc(50% + 60px)),linear-gradient(var(--tc-base),var(--tc-base));
background-size:250% 100%,auto;background-repeat:no-repeat,padding-box;animation:reluz-tc-shimmer 1.6s linear infinite}
@media (prefers-reduced-motion:reduce){.reluz-tc-shimmer{animation:none;background-image:none;color:var(--tc-base)}}
`}</style>
      <div
        className="reluz-tc-card relative w-full overflow-hidden rounded-[22px] border bg-[var(--tc-surface)] transition-[border-color] duration-500"
        style={{ borderColor: borderColor ?? "var(--tc-line)" }}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center gap-3 px-3 py-2.5 text-left outline-none transition-colors hover:bg-black/[0.03] focus-visible:bg-black/[0.04] dark:hover:bg-white/[0.03] dark:focus-visible:bg-white/[0.04]"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-[12px] border border-black/[0.08] bg-[#efeff1] text-[#1d1d1f] dark:border-white/[0.08] dark:bg-[#08080a] dark:text-[#f5f5f7]">
            {icon ?? <DefaultIcon />}
          </span>
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-[14px] font-semibold">
              {live ? (
                <span
                  className="reluz-tc-shimmer [--tc-base:#86868b] [--tc-hi:#1d1d1f] dark:[--tc-base:#6e6e73] dark:[--tc-hi:#f5f5f7]"
                >
                  {title ?? tool}
                </span>
              ) : (
                (title ?? tool)
              )}
            </span>
            {title && <span className="mt-0.5 truncate font-mono text-[11.5px] text-[#86868b] dark:text-[#6e6e73]">{tool}</span>}
          </span>
          {state === "output-available" && duration && (
            <span className="hidden shrink-0 font-mono text-[11.5px] tabular-nums text-[#86868b] sm:inline dark:text-[#6e6e73]">{duration}</span>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={state}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: reduce ? 0.1 : 0.2, ease: EASE }}
              role="status"
              className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold"
              style={{ color: meta.color, background: `color-mix(in srgb, ${meta.color} 14%, transparent)` }}
            >
              <Glyph d={PATHS[meta.icon]} size={13} spin={meta.icon === "spin"} />
              {meta.label}
            </motion.span>
          </AnimatePresence>
          <svg
            width="14"
            height="14"
            viewBox="0 0 256 256"
            fill="currentColor"
            aria-hidden="true"
            className={["shrink-0 text-[#86868b] transition-transform duration-300 dark:text-[#6e6e73]", open ? "rotate-180" : ""].join(" ")}
            style={{ transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)" }}
          >
            <path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z" />
          </svg>
        </button>

        <Collapse show={open} reduce={reduce}>
          <div id={bodyId} className="space-y-3 px-3 pb-3">
            {hasInput && <Block label="Parâmetros" value={input} cursor={state === "input-streaming"} />}
            <Collapse show={hasOutput} reduce={reduce}>
              <div className="pt-0">
                <Block label="Resultado" value={output} />
              </div>
            </Collapse>
            <Collapse show={hasError} reduce={reduce}>
              <Block label="Erro" value={error ?? ""} tone={COLORS.err} />
            </Collapse>
          </div>
        </Collapse>

        <Collapse show={asking} reduce={reduce}>
          <div className="mx-3 mb-3 flex flex-wrap items-center gap-3 rounded-[16px] border border-black/[0.08] bg-[#efeff1] p-2.5 pl-3.5 dark:border-white/[0.08] dark:bg-[#08080a]">
            <svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" className="shrink-0" style={{ color: COLORS.ask }}>
              <path
                d="M216,56v56c0,96-88,120-88,120S40,208,40,112V56a8,8,0,0,1,8-8H208A8,8,0,0,1,216,56Z"
                opacity="0.2"
              />
              <path d="M120,136V96a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm8,48a12,12,0,1,0-12-12A12,12,0,0,0,128,184ZM224,56v56c0,52.72-25.52,84.67-46.93,102.19-23.06,18.86-46,25.27-47,25.53a8,8,0,0,1-4.2,0c-1-.26-23.91-6.67-47-25.53C57.52,196.67,32,164.72,32,112V56A16,16,0,0,1,48,40H208A16,16,0,0,1,224,56Zm-16,0L48,56l0,56c0,37.3,13.82,67.51,41.07,89.81A128.25,128.25,0,0,0,128,223.62a129.3,129.3,0,0,0,39.41-22.2C194.34,179.16,208,149.07,208,112Z" />
            </svg>
            <p className="min-w-0 flex-1 text-[13px] leading-snug text-[#515154] dark:text-[#a1a1a6]">{warning}</p>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={() => onRespond?.(false)}
                className="h-8 rounded-full bg-black/[0.07] px-3.5 text-[13px] font-semibold text-[#1d1d1f] transition-[background-color,transform] duration-200 hover:bg-black/[0.11] active:scale-95 dark:bg-white/[0.08] dark:text-[#f5f5f7] dark:hover:bg-white/[0.13]"
              >
                Negar
              </button>
              <button
                type="button"
                onClick={() => onRespond?.(true)}
                className="h-8 rounded-full bg-[#1d1d1f] px-3.5 text-[13px] font-semibold text-[#f5f5f7] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[filter,transform] duration-200 hover:brightness-[1.06] active:scale-95 dark:bg-[#f4f1ea] dark:text-[#141414]"
              >
                Permitir
              </button>
            </div>
          </div>
        </Collapse>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] rounded-[inherit] p-[1.5px]"
          style={{
            background: "linear-gradient(180deg, var(--tc-lit), transparent 42%)",
            WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
            mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
            maskComposite: "exclude",
            WebkitMaskComposite: "xor",
          }}
        />
      </div>
    </div>
  );
}
