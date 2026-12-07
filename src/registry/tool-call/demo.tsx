"use client";

import { useEffect, useState } from "react";
import { ToolCall, type ToolCallProps, type ToolState } from "./tool-call";

const INPUT = { repo: "reluz/site", pull: 212, method: "squash", delete_branch: true };
const OUTPUT = { merged: true, sha: "9f3c2e1", message: "feat(sessao): cookie Secure em toda origem https" };

type DemoProps = Partial<ToolCallProps> & { approval?: boolean };

/** Ciclo da prévia: prepara, pede aprovação (ou segue direto), roda 1,5 s, mostra o resultado e recomeça. */
export function Demo({ approval = true, ...rest }: DemoProps) {
  const [state, setState] = useState<ToolState>("input-streaming");
  // trocar o controle "Pedir aprovação" recomeça o ciclo (ajuste de estado durante o render)
  const [seen, setSeen] = useState(approval);
  if (seen !== approval) {
    setSeen(approval);
    setState("input-streaming");
  }

  useEffect(() => {
    if (state === "input-streaming") {
      const t = setTimeout(() => setState(approval ? "approval-requested" : "running"), 1400);
      return () => clearTimeout(t);
    }
    if (state === "running") {
      const t = setTimeout(() => setState("output-available"), 1500);
      return () => clearTimeout(t);
    }
    if (state === "output-available" || state === "output-denied") {
      const t = setTimeout(() => setState("input-streaming"), state === "output-denied" ? 3200 : 3800);
      return () => clearTimeout(t);
    }
  }, [state, approval]);

  return (
    <ToolCall
      tool="repo.merge_pull_request"
      title="Mesclar o PR #212 no main"
      warning="Mescla no main e dispara o deploy de produção."
      duration="1.8s"
      input={INPUT}
      output={OUTPUT}
      {...rest}
      state={state}
      onRespond={(ok) => {
        setState(ok ? "running" : "output-denied");
        rest.onRespond?.(ok);
      }}
    />
  );
}
