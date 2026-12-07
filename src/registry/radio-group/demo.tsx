"use client";

import { useState } from "react";
import { RadioGroup, RadioGroupItem, type RadioGroupOrientation, type RadioGroupSize } from "./radio-group";

export type DemoProps = {
  size?: RadioGroupSize;
  orientation?: RadioGroupOrientation;
  disabled?: boolean;
  invalid?: boolean;
  showDescription?: boolean;
};

const FREQ = [
  { value: "todas", label: "Todas as notificações", description: "Mensagens, menções e atualizações." },
  { value: "mencoes", label: "Só menções", description: "Apenas quando alguém citar você." },
  { value: "nenhuma", label: "Nenhuma", description: "Silenciar tudo." },
];

const PLANS = [
  { value: "gratis", label: "Grátis", description: "1 projeto, uso pessoal.", aside: "R$ 0" },
  { value: "pro", label: "Pro", description: "Projetos ilimitados e domínio próprio.", aside: "R$ 49" },
  { value: "equipe", label: "Equipe", description: "Em breve.", aside: "R$ 99", disabled: true },
];

export function Demo({ size = "md", orientation = "vertical", disabled, invalid, showDescription = true }: DemoProps) {
  const [plan, setPlan] = useState("pro");

  return (
    <form className="flex w-full max-w-[340px] flex-col gap-5 sm:gap-7" onSubmit={(e) => e.preventDefault()}>
      <div className="flex flex-col gap-2 sm:gap-3">
        <h3 id="rg-freq" className="m-0 text-sm font-semibold text-reluz-fg">
          Notificações
        </h3>
        <RadioGroup
          aria-labelledby="rg-freq"
          name="notificacoes"
          defaultValue="mencoes"
          size={size}
          orientation={orientation}
          disabled={disabled}
          invalid={invalid}
          className="!gap-2 sm:!gap-3.5"
        >
          {FREQ.map((o) => (
            <RadioGroupItem
              key={o.value}
              value={o.value}
              label={orientation === "horizontal" ? o.label.replace("Todas as notificações", "Todas") : o.label}
              description={showDescription && orientation === "vertical" ? o.description : undefined}
            />
          ))}
        </RadioGroup>
      </div>
      <div className="flex flex-col gap-2 sm:gap-3">
        <h3 id="rg-plan" className="m-0 text-sm font-semibold text-reluz-fg">
          Plano
        </h3>
        <RadioGroup
          aria-labelledby="rg-plan"
          name="plano"
          variant="card"
          size={size}
          value={plan}
          onValueChange={setPlan}
          disabled={disabled}
          invalid={invalid}
          className="!gap-2 sm:!gap-2.5"
        >
          {PLANS.map((p) => (
            <RadioGroupItem
              key={p.value}
              value={p.value}
              label={p.label}
              description={showDescription ? p.description : undefined}
              aside={p.aside}
              disabled={p.disabled}
              className="!p-2.5 sm:!p-3.5"
            />
          ))}
        </RadioGroup>
      </div>
    </form>
  );
}
