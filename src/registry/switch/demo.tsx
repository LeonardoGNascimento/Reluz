"use client";

import { useState } from "react";
import { Switch, type SwitchLabelPosition, type SwitchSize } from "./switch";

export type DemoProps = {
  size?: SwitchSize;
  labelPosition?: SwitchLabelPosition;
  disabled?: boolean;
  invalid?: boolean;
  /** Mostra a linha de descrição em cada preferência. */
  showDescription?: boolean;
  /** Mostra ícones dentro do botão. */
  showIcons?: boolean;
};

const PREFS = [
  { id: "email", label: "Avisos por e-mail", description: "Resumo semanal das visitas ao anúncio." },
  { id: "push", label: "Notificações no celular", description: "Mensagens de interessados na hora." },
  { id: "dark", label: "Tema escuro", description: "Segue o sistema quando desligado." },
];

const Check = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Cross = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

export function Demo({ size = "md", labelPosition = "left", disabled, invalid, showDescription = true, showIcons = false }: DemoProps) {
  const [on, setOn] = useState<Record<string, boolean>>({ email: true, push: false, dark: true });
  const active = Object.values(on).filter(Boolean).length;

  return (
    <form className="flex w-full max-w-[360px] flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
      <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
        <legend className="mb-4 p-0 text-sm font-semibold text-reluz-fg">Preferências</legend>
        {PREFS.map((p) => (
          <Switch
            key={p.id}
            size={size}
            labelPosition={labelPosition}
            disabled={disabled}
            invalid={invalid}
            name={p.id}
            label={p.label}
            description={showDescription ? p.description : undefined}
            checkedIcon={showIcons ? Check : undefined}
            uncheckedIcon={showIcons ? Cross : undefined}
            checked={on[p.id]}
            onCheckedChange={(v) => setOn((s) => ({ ...s, [p.id]: v }))}
            className={labelPosition === "left" ? "w-full justify-between" : ""}
          />
        ))}
      </fieldset>
      <p className="text-[13px] text-reluz-muted" aria-live="polite">
        {active === 0 ? "Tudo desligado." : `${active} de ${PREFS.length} ligadas.`}
      </p>
    </form>
  );
}
