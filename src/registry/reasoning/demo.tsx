"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Reasoning, type ReasoningProps } from "./reasoning";

const THOUGHT =
  "O teste de login quebra só no Safari. O cookie de sessão sai com SameSite=None mas sem Secure, e o Safari descarta. Em session.ts o Secure depende de NODE_ENV, que no preview é 'test'. Vou ligar o Secure sempre que a origem for https e rodar a suíte de novo.";

const MS_PER_CHAR = 12.35; // ~81 caracteres por segundo
const HEAD_START = 4; // o texto já nasce com alguns caracteres
const CYCLE_MS = 7360;

const code = "rounded-[6px] bg-[#efeff1] px-1 font-mono text-[13.5px] dark:bg-[#08080a]";

export type ReasoningDemoProps = ReasoningProps & { speed?: number };

/** Simula o texto chegando, repete em laço e mostra a resposta embaixo. */
export function Demo({ speed = 1, autoClose = true, className, style }: ReasoningDemoProps) {
  const reduce = useReducedMotion();
  const [state, setState] = useState({ n: 0, run: 0 });

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    let start = performance.now();
    let run = 0;
    let last = -1;
    const tick = (now: number) => {
      let t = (now - start) * speed;
      if (t >= CYCLE_MS) {
        start = now;
        t = 0;
        run += 1;
        last = -1;
      }
      const n = Math.min(THOUGHT.length, HEAD_START + Math.floor(t / MS_PER_CHAR));
      if (n !== last || t === 0) {
        last = n;
        setState({ n, run });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce, speed]);

  const n = reduce ? THOUGHT.length : state.n;
  const done = n >= THOUGHT.length;

  return (
    <div
      className={[
        "w-full max-w-[520px] rounded-[22px] border border-black/[0.08] bg-white p-3 sm:p-5 text-[#1d1d1f] dark:border-white/[0.08] dark:bg-[#141416] dark:text-[#f5f5f7]",
        className ?? "",
      ].join(" ")}
      style={style}
    >
      <Reasoning
        key={state.run}
        isStreaming={!done}
        duration={6}
        autoClose={autoClose}
        autoCloseDelay={1000 / speed}
        defaultOpen={reduce ? false : undefined}
      >
        {THOUGHT.slice(0, n)}
      </Reasoning>
      <p
        className="mt-3 text-[14px] sm:mt-4 sm:text-[15px] leading-relaxed"
        style={{ opacity: done ? 1 : 0.25, transition: "opacity 0.5s" }}
      >
        Achei: o cookie de sessão perdia o <code className={code}>Secure</code> no preview. Corrigi em{" "}
        <code className={code}>session.ts</code> e os 38 testes passaram.
      </p>
    </div>
  );
}
