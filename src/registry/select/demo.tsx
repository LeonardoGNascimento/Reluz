"use client";

import { useId, useState, type ReactNode } from "react";
import { Select, type SelectItem, type SelectSize } from "./select";

export type DemoProps = {
  size?: SelectSize;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
};

const TIPOS: SelectItem[] = [
  {
    label: "Residencial",
    options: [
      { value: "apartamento", label: "Apartamento" },
      { value: "casa", label: "Casa" },
      { value: "cobertura", label: "Cobertura", disabled: true },
      { value: "kitnet", label: "Kitnet" },
    ],
  },
  {
    label: "Comercial",
    options: [
      { value: "sala", label: "Sala comercial" },
      { value: "loja", label: "Loja" },
      { value: "galpao", label: "Galpão" },
    ],
  },
];

const ORDEM: SelectItem[] = [
  { value: "relevancia", label: "Mais relevantes" },
  { value: "menor", label: "Menor preço" },
  { value: "maior", label: "Maior preço" },
  { value: "recentes", label: "Mais recentes" },
  { value: "area", label: "Maior área" },
];

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (p: { id: string; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const msgId = `${id}-msg`;
  const msg = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-reluz-fg">
        {label}
      </label>
      {children({ id, "aria-describedby": msg ? msgId : undefined })}
      {msg && (
        <p id={msgId} className={`text-[13px] ${error ? "text-reluz-danger" : "text-reluz-muted"}`}>
          {msg}
        </p>
      )}
    </div>
  );
}

export function Demo({ size = "md", placeholder = "Selecione o tipo", disabled, invalid }: DemoProps) {
  const [tipo, setTipo] = useState("");
  const [ordem, setOrdem] = useState("relevancia");

  return (
    <div className="flex w-full max-w-[320px] flex-col gap-5">
      <Field label="Tipo de imóvel" hint="Setas, Home/End e digitação funcionam com a lista aberta.">
        {(p) => (
          <Select
            {...p}
            name="tipo"
            options={TIPOS}
            size={size}
            placeholder={placeholder}
            disabled={disabled}
            invalid={invalid}
            value={tipo}
            onValueChange={setTipo}
          />
        )}
      </Field>
      <Field label="Ordenar por" hint={`Valor atual: ${ordem}`}>
        {(p) => <Select {...p} name="ordem" options={ORDEM} size={size} value={ordem} onValueChange={setOrdem} />}
      </Field>
    </div>
  );
}
