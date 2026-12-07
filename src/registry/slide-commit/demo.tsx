"use client";

import { SlideCommit, type SlideCommitProps } from "./slide-commit";

export type SlideCommitDemoProps = SlideCommitProps & {
  /** instant: confirma na hora · success: promise que resolve · error: promise que rejeita */
  outcome?: "instant" | "success" | "error";
  /** tempo (ms) que a promise do exemplo demora para responder */
  delay?: number;
};

export function Demo({ outcome = "instant", delay = 1400, ...props }: SlideCommitDemoProps) {
  const onConfirm =
    outcome === "instant"
      ? undefined
      : () =>
          new Promise<void>((resolve, reject) => {
            setTimeout(outcome === "success" ? resolve : () => reject(new Error("recusado")), delay);
          });
  return <SlideCommit {...props} onConfirm={onConfirm} />;
}
