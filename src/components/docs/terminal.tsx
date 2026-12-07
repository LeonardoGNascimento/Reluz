import type { ReactNode } from "react";
import { CopyButton } from "./copy-button";

/** Janela de terminal da página inicial: barra com título mono e "copiar", corpo escuro. */
export function Terminal({
  title,
  copy,
  copyLabel,
  children,
  className = "",
  bodyClassName = "",
}: {
  title: ReactNode;
  copy?: string;
  copyLabel?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-[10px] border border-border bg-panel ${className}`}>
      <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-2 font-mono text-[12px] text-faint">
        <span className="min-w-0 truncate">{title}</span>
        {copy ? <CopyButton text={copy} label={copyLabel} /> : null}
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}

/** Linha de comando "$ npx reluz-ui add <slug>" com o slug em âmbar. */
export function InstallLine({ slug }: { slug: string }) {
  return (
    <p className="truncate font-mono text-[14px] text-fg md:text-[15px]">
      <span className="text-faint">$ </span>
      npx reluz-ui add <span className="text-accent">{slug}</span>
    </p>
  );
}
