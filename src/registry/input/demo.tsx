"use client";

import { useId, useState, type ReactNode } from "react";
import { Input, type InputProps, type InputSize } from "./input";

export type DemoProps = {
  size?: InputSize;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  clearable?: boolean;
  /** Adorno do campo principal: none, icon, prefix ou suffix. */
  adornment?: string;
};

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (p: Pick<InputProps, "id" | "aria-describedby">) => ReactNode }) {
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

const MailIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="m4 7 8 6 8-6" />
  </svg>
);

export function Demo({ size = "md", type = "text", placeholder = "voce@empresa.com.br", disabled, readOnly, invalid, clearable = true, adornment = "icon" }: DemoProps) {
  const [value, setValue] = useState("");
  const [pass, setPass] = useState("abc");
  const main: Partial<InputProps> =
    adornment === "icon" ? { startAdornment: MailIcon } : adornment === "prefix" ? { startAdornment: "R$" } : adornment === "suffix" ? { endAdornment: "kg" } : {};

  return (
    <div className="flex w-full max-w-[340px] flex-col gap-3.5">
      <Field label="Campo de exemplo" hint="Use os controles ao lado para testar.">
        {(p) => (
          <Input
            {...p}
            {...main}
            size={size}
            type={type}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            invalid={invalid}
            clearable={clearable}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
      </Field>
      <Field label="Senha" error={pass.length < 8 ? "Use pelo menos 8 caracteres." : undefined} hint="Tudo certo por aqui.">
        {(p) => <Input {...p} invalid={pass.length < 8} size={size} type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />}
      </Field>
      <div className="hidden sm:block">
      <Field label="Valor do anúncio">
        {(p) => <Input {...p} size={size} inputMode="numeric" startAdornment="R$" endAdornment=",00" placeholder="0" defaultValue="289" clearable />}
      </Field>
      </div>
    </div>
  );
}
