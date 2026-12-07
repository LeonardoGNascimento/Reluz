"use client";

import { useState } from "react";
import { Checkbox, type CheckboxSize, type CheckedState } from "./checkbox";

export type DemoProps = {
  size?: CheckboxSize;
  disabled?: boolean;
  invalid?: boolean;
  /** Mostra a linha de descrição em cada opção. */
  showDescription?: boolean;
};

const OPTIONS = [
  { id: "wifi", label: "Wi-Fi", description: "Internet gratuita em todos os ambientes." },
  { id: "garagem", label: "Garagem coberta", description: "Uma vaga por apartamento." },
  { id: "pets", label: "Aceita animais", description: "Cães e gatos de pequeno porte." },
  { id: "piscina", label: "Piscina", description: "Aquecida, aberta das 7h às 22h." },
];

export function Demo({ size = "md", disabled, invalid, showDescription = true }: DemoProps) {
  const [picked, setPicked] = useState<string[]>(["wifi", "pets"]);
  const all: CheckedState = picked.length === OPTIONS.length ? true : picked.length === 0 ? false : "indeterminate";

  const toggle = (id: string, on: boolean) => setPicked((p) => (on ? [...p, id] : p.filter((x) => x !== id)));

  return (
    <form className="flex w-full max-w-[320px] flex-col gap-3.5" onSubmit={(e) => e.preventDefault()}>
      <fieldset className="m-0 flex min-w-0 flex-col gap-3.5 border-0 p-0">
        <legend className="mb-3 p-0 text-sm font-semibold text-reluz-fg">Comodidades</legend>
        <Checkbox
          size={size}
          disabled={disabled}
          invalid={invalid}
          label="Selecionar todas"
          checked={all}
          onCheckedChange={(on) => setPicked(on ? OPTIONS.map((o) => o.id) : [])}
        />
        <div className="ml-[9px] flex flex-col gap-3.5 border-l border-reluz-border pl-5">
          {OPTIONS.map((o) => (
            <Checkbox
              key={o.id}
              size={size}
              disabled={disabled}
              invalid={invalid && !picked.includes(o.id)}
              name="comodidades"
              value={o.id}
              label={o.label}
              description={showDescription ? o.description : undefined}
              checked={picked.includes(o.id)}
              onCheckedChange={(on) => toggle(o.id, on)}
            />
          ))}
        </div>
      </fieldset>
      <p className="text-[13px] text-reluz-muted" aria-live="polite">
        {picked.length === 0 ? "Nenhuma selecionada." : `${picked.length} de ${OPTIONS.length} selecionadas.`}
      </p>
    </form>
  );
}
