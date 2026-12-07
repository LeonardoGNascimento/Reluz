"use client";

import type { ComponentMeta, Values } from "@/lib/meta";

type Props = {
  meta: ComponentMeta;
  values: Values;
  onChange: (key: string, value: Values[string]) => void;
  onPreset: (values: Values) => void;
  onReset: () => void;
};

function fmt(n: number, step: number) {
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return n.toFixed(decimals);
}

function swatch(v: Values) {
  const cs = Object.values(v).filter(
    (x): x is string => typeof x === "string" && /^#[0-9a-f]{3,8}$/i.test(x),
  );
  if (!cs.length) return null;
  const [a, b = a, c = b] = cs.slice(-3);
  return `conic-gradient(${a} 0 33%, ${b} 0 66%, ${c} 0)`;
}

export function Controls({ meta, values, onChange, onPreset, onReset }: Props) {
  const activePreset = meta.presets.find((p) =>
    Object.entries(p.values).every(
      ([k, v]) => String(values[k]).toLowerCase() === String(v).toLowerCase(),
    ),
  );

  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-panel">
      <div className="flex items-center justify-between border-b border-border px-4 py-2 font-mono text-[12px] text-faint">
        <p>controles</p>
        <button
          type="button"
          onClick={onReset}
          className="rounded px-1.5 py-0.5 text-muted transition-colors hover:text-fg focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
        >
          restaurar
        </button>
      </div>

      {meta.presets.length > 0 && (
        <div className="border-b border-border px-4 py-3.5">
          <p className="mb-2.5 text-[12px] text-muted">
            {meta.presets.some((p) => swatch(p.values)) ? "Paleta" : "Predefinições"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {meta.presets.map((p) => {
              const on = activePreset?.name === p.name;
              const bg = swatch(p.values);
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => onPreset(p.values)}
                  aria-pressed={on}
                  className={`flex items-center gap-1.5 rounded-md border border-border py-1 pr-2 text-[12px] text-muted transition-colors hover:text-fg aria-pressed:border-accent aria-pressed:text-accent ${bg ? "pl-1" : "pl-2"}`}
                >
                  {bg && (
                    <span
                      aria-hidden
                      className="size-4 rounded-[4px]"
                      style={{ background: bg, boxShadow: `inset 0 0 0 1px rgb(0 0 0 / .08)` }}
                    />
                  )}
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {meta.groups.map((group) => (
        <fieldset
          key={group.title}
          className="border-b border-border px-4 py-3.5 last:border-b-0"
        >
          <legend className="sr-only">{group.title}</legend>
          <p aria-hidden className="mb-2.5 text-[12px] text-muted">
            {group.title}
          </p>
          <div
            className={
              group.controls.every((c) => c.kind === "color")
                ? "grid grid-cols-2 gap-2"
                : "space-y-3"
            }
          >
            {group.controls.map((c) => {
              const id = `ctl-${c.key}`;
              if (c.kind === "color") {
                const v = String(values[c.key]);
                return (
                  <label
                    key={c.key}
                    htmlFor={id}
                    className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5"
                  >
                    <input
                      id={id}
                      type="color"
                      className="reluz-swatch size-5 shrink-0"
                      value={v}
                      onChange={(e) => onChange(c.key, e.target.value)}
                    />
                    <span className="min-w-0">
                      <span className="block text-[11px] leading-tight text-muted">
                        {c.label}
                      </span>
                      <span className="block font-mono text-[11px] leading-tight uppercase">
                        {v}
                      </span>
                    </span>
                  </label>
                );
              }
              if (c.kind === "range") {
                const v = Number(values[c.key]);
                const fill = ((v - c.min) / (c.max - c.min)) * 100;
                const disabled =
                  c.key === "pointerStrength" && values.interactive === false;
                return (
                  <div
                    key={c.key}
                    className={disabled ? "opacity-40" : undefined}
                  >
                    <div className="mb-0.5 flex items-baseline justify-between">
                      <label htmlFor={id} className="text-[13px]">
                        {c.label}
                      </label>
                      <output
                        htmlFor={id}
                        className="font-mono text-[12px] text-muted tabular-nums"
                      >
                        {fmt(v, c.step)}
                      </output>
                    </div>
                    <input
                      id={id}
                      type="range"
                      className="reluz-range"
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      value={v}
                      disabled={disabled}
                      style={{ ["--fill" as string]: `${fill}%` }}
                      onChange={(e) => onChange(c.key, Number(e.target.value))}
                    />
                  </div>
                );
              }
              if (c.kind === "select") {
                return (
                  <div key={c.key}>
                    <label htmlFor={id} className="mb-1 block text-[13px]">
                      {c.label}
                    </label>
                    <div
                      className="flex flex-wrap gap-1"
                      role="radiogroup"
                      id={id}
                    >
                      {c.options.map((o) => (
                        <button
                          key={o.value}
                          type="button"
                          role="radio"
                          aria-checked={values[c.key] === o.value}
                          onClick={() => onChange(c.key, o.value)}
                          className="rounded-md border border-border px-2 py-1 text-[12px] text-muted transition-colors hover:text-fg aria-checked:border-accent aria-checked:text-accent"
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              if (c.kind === "text") {
                return (
                  <div key={c.key}>
                    <label htmlFor={id} className="mb-1 block text-[13px]">
                      {c.label}
                    </label>
                    <input
                      id={id}
                      type="text"
                      value={String(values[c.key])}
                      onChange={(e) => onChange(c.key, e.target.value)}
                      className="w-full rounded-md border border-border bg-transparent px-2 py-1.5 text-[13px] outline-none focus:border-accent"
                    />
                  </div>
                );
              }
              const on = Boolean(values[c.key]);
              return (
                <div key={c.key} className="flex items-center justify-between">
                  <label htmlFor={id} className="text-[13px]">
                    {c.label}
                  </label>
                  <button
                    id={id}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => onChange(c.key, !on)}
                    className="relative h-5 w-9 rounded-full bg-border transition-colors aria-checked:bg-accent"
                  >
                    <span
                      className="absolute top-0.5 left-0.5 size-4 rounded-full bg-bg shadow-sm transition-transform duration-200"
                      style={{ transform: on ? "translateX(16px)" : undefined }}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
