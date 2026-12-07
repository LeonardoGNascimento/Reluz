"use client";

import { useId, useState, type ReactNode } from "react";
import { Textarea, type TextareaProps, type TextareaResize, type TextareaSize } from "./textarea";

export type DemoProps = {
  size?: TextareaSize;
  placeholder?: string;
  rows?: number;
  autoResize?: boolean;
  minRows?: number;
  maxRows?: number;
  resize?: TextareaResize;
  /** 0 desliga o limite e o contador. */
  maxLength?: number;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
};

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (p: Pick<TextareaProps, "id" | "aria-describedby">) => ReactNode;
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

export function Demo({
  size = "md",
  placeholder = "Conte o que aconteceu…",
  rows = 3,
  autoResize = false,
  minRows = 2,
  maxRows = 6,
  resize = "vertical",
  maxLength = 200,
  disabled,
  readOnly,
  invalid,
}: DemoProps) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const limit = maxLength > 0 ? maxLength : undefined;

  return (
    <div className="flex w-full max-w-[360px] flex-col gap-5">
      <Field label="Mensagem" hint="Use os controles ao lado para testar.">
        {(p) => (
          <Textarea
            {...p}
            size={size}
            placeholder={placeholder}
            rows={rows}
            autoResize={autoResize}
            minRows={minRows}
            maxRows={maxRows}
            resize={resize}
            maxLength={limit}
            disabled={disabled}
            readOnly={readOnly}
            invalid={invalid}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </Field>
      <Field
        label="Observações do imóvel"
        error={note.trim().length > 0 && note.trim().length < 20 ? "Descreva com pelo menos 20 caracteres." : undefined}
        hint="Cresce até 5 linhas e depois rola."
      >
        {(p) => (
          <Textarea
            {...p}
            size={size}
            autoResize
            minRows={2}
            maxRows={5}
            placeholder="Reformado, vaga coberta, aceita financiamento…"
            invalid={note.trim().length > 0 && note.trim().length < 20}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
      </Field>
    </div>
  );
}
