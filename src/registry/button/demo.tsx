"use client";

import { Button, type ButtonProps, type ButtonVariant } from "./button";

const VARIANTS: { variant: ButtonVariant; label: string }[] = [
  { variant: "primary", label: "Primário" },
  { variant: "secondary", label: "Secundário" },
  { variant: "outline", label: "Contorno" },
  { variant: "ghost", label: "Fantasma" },
  { variant: "danger", label: "Excluir" },
  { variant: "link", label: "Link" },
];

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Plus = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** Duas linhas: todas as variantes e todos os tamanhos (com ícones). Os controles do playground valem para as duas. */
export function Demo({ className, variant = "primary", size = "md", children, ...rest }: Extract<ButtonProps, { as?: "button" }>) {
  const rowSize = size === "icon" ? "md" : size;
  return (
    <div className={`flex flex-col items-center gap-8 p-6 ${className ?? ""}`}>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {VARIANTS.map((v) => (
          <Button key={v.variant} {...rest} variant={v.variant} size={rowSize}>
            {v.label}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button {...rest} variant={variant} size="sm" leftIcon={<Plus />}>
          {children || "Novo"}
        </Button>
        <Button {...rest} variant={variant} size="md" leftIcon={<Plus />}>
          {children || "Novo"}
        </Button>
        <Button {...rest} variant={variant} size="lg" rightIcon={<Arrow />}>
          {children || "Continuar"}
        </Button>
        <Button {...rest} variant={variant} size="icon" aria-label="Adicionar">
          <Plus />
        </Button>
        <Button loading={rest.loading} disabled={rest.disabled} as="a" href="#" variant={variant} size="md" rightIcon={<Arrow />} onClick={(e) => e.preventDefault()}>
          Abrir como link
        </Button>
      </div>
    </div>
  );
}
