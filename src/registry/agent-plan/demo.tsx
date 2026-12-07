"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { AgentPlan, type AgentPlanProps, type PlanStep } from "./agent-plan";

const BASE: Omit<PlanStep, "status">[] = [
  { id: "1", title: "Ler o relato e reproduzir", meta: "2 arquivos", items: [{ text: "Abri a issue #88 e reproduzi no Safari 18", files: ["login.spec.ts"] }] },
  { id: "2", title: "Achar a causa", meta: "cookie", items: [{ text: "SameSite=None sem Secure no preview", files: ["session.ts", "env.ts"] }] },
  {
    id: "3",
    title: "Corrigir e testar",
    meta: "38 testes",
    items: [{ text: "Secure ligado em toda origem https", files: ["session.ts"] }, { text: "Suíte inteira passou em 41 s" }],
  },
  { id: "4", title: "Abrir o PR", meta: "#212", items: [{ text: "fix(session): Secure em toda origem https" }] },
];

/** Roda o plano em laço: cada passo dura 1,7 s e o resultado final fica parado por 7 s. */
export function Demo({ speed = 1, isStreaming: _s, steps: _t, title = "Corrigir o login no Safari", subtitle = "Issue #88 · Lia (Agente)", ...rest }: Partial<AgentPlanProps> & { speed?: number }) {
  void _s;
  void _t;
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (reduce) {
      const t = setTimeout(() => setPhase(BASE.length), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setPhase((p) => (p >= BASE.length ? 0 : p + 1)), (phase >= BASE.length ? 7000 : 1700) / Math.max(speed, 0.1));
    return () => clearTimeout(t);
  }, [phase, speed, reduce]);

  const steps: PlanStep[] = BASE.map((s, i) => ({ ...s, status: i < phase ? "done" : i === phase ? "running" : "pending" }));
  return (
    <div className="w-full max-w-[540px]">
      <AgentPlan {...rest} title={title} subtitle={subtitle} steps={steps} isStreaming={phase < BASE.length} />
    </div>
  );
}
