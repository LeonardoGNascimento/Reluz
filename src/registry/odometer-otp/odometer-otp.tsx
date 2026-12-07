"use client";

import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";

export type OdometerOtpHandle = {
  /** Digita o código dígito a dígito, como uma pessoa digitando. Resolve ao terminar. */
  type: (code: string) => Promise<void>;
  /** Apaga tudo e volta ao estado inicial. */
  clear: () => void;
  /** Foca o campo. */
  focus: () => void;
};

export type OdometerOtpProps = {
  /** Confere o código. Devolva (ou resolva) true para aceitar. */
  verify?: (code: string) => boolean | Promise<boolean>;
  /** Código certo fixo, para demonstração. Sem `verify` e sem `expected`, qualquer código passa. */
  expected?: string;
  /** Quantidade de dígitos. */
  length?: number;
  /** Dígitos por bloco. */
  groupSize?: number;
  /** Tempo mínimo da onda de conferência, em ms. */
  checkTime?: number;
  /** Quanto tempo o aviso de erro fica aberto antes de o anel voltar, em ms. */
  errorTime?: number;
  /** Cor do anel de foco e do link de reenviar. */
  accent?: string;
  /** Cor do check de sucesso. */
  success?: string;
  /** Cor do texto de erro. */
  danger?: string;
  /** Tamanho dos dígitos em px; os blocos acompanham. */
  size?: number;
  /** "auto" segue a classe `dark` do documento. */
  theme?: "light" | "dark" | "auto";
  title?: ReactNode;
  description?: ReactNode;
  errorLabel?: string;
  resendPrompt?: string;
  /** Texto do link de reenviar. Vazio esconde a linha. */
  resendLabel?: string;
  /** Ícone acima do título. Omitido = avião de papel; `null` esconde. */
  icon?: ReactNode;
  /** Valor controlado (só dígitos). */
  value?: string;
  defaultValue?: string;
  /** Nome do campo, para funcionar dentro de um <form>. */
  name?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  onChange?: (code: string) => void;
  onSuccess?: (code: string) => void;
  onError?: (code: string) => void;
  onResend?: () => void;
  ref?: Ref<OdometerOtpHandle>;
  className?: string;
  style?: CSSProperties;
};

type Status = "idle" | "checking" | "success" | "error";

type Cell = {
  ch: string;
  typed: boolean;
  key: number;
  dir: "up" | "down";
  delay: number;
  out: { ch: string; typed: boolean; key: number } | null;
};

const SLOT = 0.55;
const PAD = 0.39;
const GUTTER = 0.2;

const digitsOnly = (s: string, max: number) => s.replace(/\D/g, "").slice(0, max);

function initialCells(n: number, value: string): Cell[] {
  return Array.from({ length: n }, (_, i) => ({
    ch: value[i] ?? "0",
    typed: i < value.length,
    key: 0,
    dir: "down" as const,
    delay: (n - 1 - i) * 22,
    out: null,
  }));
}

function nextCells(prev: Cell[], value: string, stagger: boolean): Cell[] {
  const n = prev.length;
  return prev.map((c, i) => {
    const typed = i < value.length;
    const ch = typed ? value[i] : "0";
    if (ch === c.ch && typed === c.typed) return c;
    return {
      ch,
      typed,
      key: c.key + 1,
      dir: typed ? "up" : "down",
      delay: stagger ? (n - 1 - i) * 22 : 0,
      out: { ch: c.ch, typed: c.typed, key: c.key },
    };
  });
}

const CSS = `
.reluz-otp{--o-ink:#0b1320;--o-muted:#8e8e8e;--o-ghost:#dadada;--o-pill:rgb(0 0 0/.047);--o-text:#0d0d0f;--o-sub:#7d7d80;
--o-bad-mix:9%;--o-ok-mix:32%;
--o-ok:color-mix(in srgb,var(--o-success) var(--o-ok-mix),transparent);
--o-bad-bg:color-mix(in srgb,var(--o-danger) var(--o-bad-mix),transparent);
position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;max-width:100%;color:var(--o-text);
font-family:inherit;-webkit-font-smoothing:antialiased}
.reluz-otp[data-theme=dark]{--o-ink:#f4f6fa;--o-muted:#9a9ca4;--o-ghost:rgb(255 255 255/.16);--o-pill:rgb(255 255 255/.065);--o-text:#f4f5f7;--o-sub:#8d8f96;--o-ok-mix:26%;--o-bad-mix:16%}
html.dark .reluz-otp[data-theme=auto]{--o-ink:#f4f6fa;--o-muted:#9a9ca4;--o-ghost:rgb(255 255 255/.16);--o-pill:rgb(255 255 255/.065);--o-text:#f4f5f7;--o-sub:#8d8f96;--o-ok-mix:26%;--o-bad-mix:16%}
.reluz-otp-icon{width:50px;height:41px;margin-bottom:18px}
.reluz-otp-title{margin:0;font-size:18px;font-weight:600;letter-spacing:-.01em;line-height:1.25}
.reluz-otp-desc{max-width:36em;margin:9px 0 0;font-size:12.75px;line-height:1.4;color:var(--o-sub);white-space:pre-line}
.reluz-otp-field{position:relative;display:flex;gap:${GUTTER}em;margin-top:24px;font-size:var(--o-size);font-weight:650;line-height:1;font-variant-numeric:tabular-nums}
.reluz-otp-input{position:absolute;inset:-6px;z-index:3;width:calc(100% + 12px);height:calc(100% + 12px);margin:0;padding:0;border:0;
border-radius:.4em;background:transparent;color:transparent;caret-color:transparent;font-size:16px;outline:none;cursor:text;opacity:0}
.reluz-otp-input:disabled{cursor:default}
.reluz-otp-group{position:relative;display:flex;align-items:center;justify-content:center;height:1.25em;border-radius:.31em;background:var(--o-pill);
transition:background-color .22s ease calc(var(--g)*150ms)}
.reluz-otp-ring{position:absolute;top:-.068em;left:0;z-index:2;height:1.386em;border:.038em solid var(--o-accent);border-radius:.378em;
pointer-events:none;opacity:0;transition:transform .42s cubic-bezier(.3,1.25,.45,1),width .3s ease,opacity .2s ease}
.reluz-otp[data-focus][data-state=idle] .reluz-otp-ring{opacity:1}
.reluz-otp-digits{display:flex;transition:opacity .16s ease calc(var(--g)*150ms),filter .16s ease calc(var(--g)*150ms)}
.reluz-otp-slot{position:relative;width:${SLOT}em;height:1em;color:var(--o-ghost);transition:color .18s ease}
.reluz-otp-slot[data-tone=next]{color:var(--o-muted)}
.reluz-otp-slot[data-tone=ink]{color:var(--o-ink)}
.reluz-otp-layer{position:absolute;inset:0;display:grid;place-items:center;transform-origin:50% 50%}
.reluz-otp-layer[data-phase=in][data-dir=up]{animation:reluz-otp-in-up .24s cubic-bezier(.2,.8,.25,1) both var(--d,0ms)}
.reluz-otp-layer[data-phase=in][data-dir=down]{animation:reluz-otp-in-down .3s cubic-bezier(.2,.8,.25,1) both var(--d,0ms)}
.reluz-otp-layer[data-phase=out][data-dir=up]{animation:reluz-otp-out-up .2s cubic-bezier(.4,0,.7,.4) both var(--d,0ms)}
.reluz-otp-layer[data-phase=out][data-dir=down]{animation:reluz-otp-out-down .26s cubic-bezier(.4,0,.7,.4) both var(--d,0ms)}
@keyframes reluz-otp-in-up{from{transform:translateY(.5em) scale(.12);opacity:0}35%{opacity:1}to{transform:none;opacity:1}}
@keyframes reluz-otp-out-up{from{transform:none;opacity:1}to{transform:translateY(-.5em) scale(.18);opacity:0}}
@keyframes reluz-otp-in-down{from{transform:translateY(-.5em) scale(.18);opacity:0;filter:blur(.03em)}40%{opacity:.8}to{transform:none;opacity:1;filter:blur(0)}}
@keyframes reluz-otp-out-down{from{transform:none;opacity:1}to{transform:translateY(.42em) scale(.3);opacity:0;filter:blur(.02em)}}
.reluz-otp[data-state=checking] .reluz-otp-slot{animation:reluz-otp-wave 1.05s ease-in-out infinite calc(var(--i)*75ms - 1.05s)}
@keyframes reluz-otp-wave{0%,100%{color:var(--o-ink)}45%{color:var(--o-muted);opacity:.62}}
.reluz-otp[data-state=success] .reluz-otp-group{background:var(--o-ok)}
.reluz-otp[data-state=success] .reluz-otp-digits{opacity:0;filter:blur(.06em)}
.reluz-otp-badge{position:absolute;left:50%;top:50%;width:.58em;height:.58em;margin:-.29em 0 0 -.29em;border-radius:50%;background:var(--o-success);transform:scale(0);pointer-events:none}
.reluz-otp-badge svg{position:absolute;inset:0;width:100%;height:100%}
.reluz-otp-badge path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:12;stroke-dashoffset:12}
.reluz-otp[data-state=success] .reluz-otp-badge{animation:reluz-otp-dot .36s cubic-bezier(.3,1.4,.5,1) both calc(120ms + var(--g)*150ms)}
.reluz-otp[data-state=success] .reluz-otp-badge path{animation:reluz-otp-tick .2s ease-out both calc(300ms + var(--g)*150ms)}
@keyframes reluz-otp-dot{0%{transform:scale(0)}40%{transform:scale(.42)}62%{transform:scale(.42)}100%{transform:scale(1)}}
@keyframes reluz-otp-tick{to{stroke-dashoffset:0}}
.reluz-otp-error{display:grid;grid-template-rows:0fr;transition:grid-template-rows .14s ease-out}
.reluz-otp-error>div{min-height:0;overflow:hidden}
.reluz-otp-error span{display:inline-block;margin-top:15px;padding:5px 11px;border-radius:999px;background:var(--o-bad-bg);color:var(--o-danger);
font-size:12.5px;font-weight:500;line-height:1.3;opacity:0;transform:scale(.82);transition:opacity .1s ease,transform .14s ease}
.reluz-otp[data-state=error] .reluz-otp-error{grid-template-rows:1fr;transition:grid-template-rows .28s cubic-bezier(.3,.9,.3,1)}
.reluz-otp[data-state=error] .reluz-otp-error span{opacity:1;transform:none;transition:opacity .2s ease .1s,transform .3s cubic-bezier(.3,1.4,.5,1) .1s}
.reluz-otp-foot{margin:17px 0 0;font-size:12.5px;color:var(--o-sub)}
.reluz-otp-foot button{padding:0;border:0;background:none;color:var(--o-accent);font:inherit;cursor:pointer}
.reluz-otp-foot button:focus-visible{outline:2px solid var(--o-accent);outline-offset:2px;border-radius:4px}
.reluz-otp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){
.reluz-otp-layer[data-phase]{animation-duration:1ms!important}
.reluz-otp[data-state=checking] .reluz-otp-slot{animation:none}
.reluz-otp-ring{transition:opacity .2s ease}
}
`;

function PaperPlane() {
  return (
    <svg className="reluz-otp-icon" viewBox="0 0 54 44" aria-hidden="true">
      <path d="M50 4 4 21.5l14 5.2 5.4 12.3 6.6-8.6 9 6.6Z" fill="#a6defe" />
      <path d="M50 4 18 26.7l5.4 12.3 3.1-9.2Z" fill="#62b8f6" />
      <path d="m23.4 39 3.1-9.2 4.2 2.9-4.6 6.3Z" fill="#4aa9f2" />
    </svg>
  );
}

export function OdometerOtp({
  verify,
  expected,
  length = 6,
  groupSize = 3,
  checkTime = 1100,
  errorTime = 1000,
  accent = "#5bb8f2",
  success = "#47bcfe",
  danger = "#e5383b",
  size = 48,
  theme = "auto",
  title = "Digite seu código",
  description,
  errorLabel = "Código incorreto",
  resendPrompt = "Não recebeu o código?",
  resendLabel = "Reenviar",
  icon,
  value,
  defaultValue = "",
  name,
  disabled,
  autoFocus,
  onChange,
  onSuccess,
  onError,
  onResend,
  ref,
  className,
  style,
}: OdometerOtpProps) {
  const n = Math.max(1, Math.round(length));
  const gs = Math.max(1, Math.min(n, Math.round(groupSize)));
  const uid = useId();
  const controlled = value !== undefined;
  const [inner, setInner] = useState(() => digitsOnly(defaultValue, n));
  const digits = controlled ? digitsOnly(value, n) : inner;
  const [status, setStatus] = useState<Status>("idle");
  const [focus, setFocus] = useState(false);
  const [stagger, setStagger] = useState(false);
  const [cells, setCells] = useState<Cell[]>(() => initialCells(n, digits));
  const [prevDigits, setPrevDigits] = useState(digits);
  const [live, setLive] = useState("");

  if (prevDigits !== digits || cells.length !== n) {
    setPrevDigits(digits);
    setCells(cells.length !== n ? initialCells(n, digits) : nextCells(cells, digits, stagger));
  }

  const inputRef = useRef<HTMLInputElement>(null);
  const digitsRef = useRef(digits);
  const statusRef = useRef<Status>("idle");
  const timers = useRef<number[]>([]);
  const token = useRef(0);
  const cb = useRef({ verify, expected, onChange, onSuccess, onError, onResend, checkTime, errorTime, n, errorLabel });
  useEffect(() => {
    cb.current = { verify, expected, onChange, onSuccess, onError, onResend, checkTime, errorTime, n, errorLabel };
  });
  useEffect(() => {
    digitsRef.current = digits;
  }, [digits]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  const cancel = useCallback(() => {
    token.current += 1;
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);
  useEffect(() => cancel, [cancel]);

  const go = useCallback((s: Status) => {
    statusRef.current = s;
    setStatus(s);
  }, []);

  const setValue = useCallback(
    (next: string) => {
      digitsRef.current = next;
      setInner(next);
      cb.current.onChange?.(next);
    },
    [],
  );

  const check = useCallback(
    (code: string) => {
      const mine = ++token.current;
      later(() => {
        if (token.current !== mine) return;
        go("checking");
        const started = performance.now();
        const c = cb.current;
        Promise.resolve()
          .then(() => (c.verify ? c.verify(code) : c.expected !== undefined ? code === c.expected : true))
          .catch(() => false)
          .then((ok) => {
            const wait = Math.max(0, cb.current.checkTime - (performance.now() - started));
            later(() => {
              if (token.current !== mine) return;
              if (ok) {
                go("success");
                setLive("Código confirmado");
                cb.current.onSuccess?.(code);
              } else {
                go("error");
                setLive(cb.current.errorLabel);
                setStagger(true);
                setValue("");
                cb.current.onError?.(code);
                later(() => {
                  if (token.current !== mine) return;
                  go("idle");
                }, cb.current.errorTime);
              }
            }, wait);
          });
      }, 220);
    },
    [go, later, setValue],
  );

  const change = useCallback(
    (raw: string) => {
      const s = statusRef.current;
      if (s === "checking" || s === "success") return;
      const next = digitsOnly(raw, cb.current.n);
      if (s === "error") {
        cancel();
        go("idle");
      }
      setStagger(false);
      digitsRef.current = next;
      if (!controlled) setInner(next);
      cb.current.onChange?.(next);
      if (next.length === cb.current.n) check(next);
    },
    [cancel, check, controlled, go],
  );

  const clear = useCallback(() => {
    cancel();
    go("idle");
    setLive("");
    setStagger(false);
    if (digitsRef.current !== "") setValue("");
  }, [cancel, go, setValue]);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => inputRef.current?.focus(),
      clear,
      type: (code: string) =>
        new Promise<void>((resolve) => {
          const chars = digitsOnly(code, cb.current.n).split("");
          const step = () => {
            const ch = chars.shift();
            if (ch === undefined) return resolve();
            change(digitsRef.current + ch);
            if (chars.length) later(step, 150);
            else resolve();
          };
          step();
        }),
    }),
    [change, clear, later],
  );

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const groups: number[][] = [];
  for (let i = 0; i < n; i += gs) groups.push(Array.from({ length: Math.min(gs, n - i) }, (_, k) => i + k));
  const gw = (k: number) => SLOT * k + PAD * 2;
  const active = Math.min(digits.length, n - 1);
  const activeGroup = Math.floor(active / gs);
  const ringX = groups.slice(0, activeGroup).reduce((a, g) => a + gw(g.length) + GUTTER, 0);
  const ringW = gw(groups[activeGroup].length) + 0.136;

  const locked = disabled || status === "checking" || status === "success";
  const desc =
    description ?? `Enviamos um código de ${n} dígitos para o seu e-mail.\nDigite abaixo para continuar.`;
  const errId = `${uid}-err`;

  const vars = {
    "--o-size": `${size}px`,
    "--o-accent": accent,
    "--o-success": success,
    "--o-danger": danger,
    ...style,
  } as CSSProperties;

  return (
    <div
      className={`reluz-otp${className ? ` ${className}` : ""}`}
      data-theme={theme}
      data-state={status}
      data-focus={focus ? "" : undefined}
      style={vars}
    >
      <style>{CSS}</style>
      {icon === undefined ? <PaperPlane /> : icon}
      {title ? <h3 className="reluz-otp-title">{title}</h3> : null}
      {desc ? <p className="reluz-otp-desc">{desc}</p> : null}
      <div className="reluz-otp-field">
        <input
          ref={inputRef}
          className="reluz-otp-input"
          name={name}
          value={digits}
          disabled={locked}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={n}
          spellCheck={false}
          aria-label={`Código de verificação, ${n} dígitos`}
          aria-invalid={status === "error" || undefined}
          aria-describedby={errId}
          onChange={(e) => change(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onSelect={(e) => {
            const el = e.currentTarget;
            if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
          }}
        />
        <span
          className="reluz-otp-ring"
          aria-hidden="true"
          style={{ width: `${ringW}em`, transform: `translateX(${ringX - 0.068}em)` }}
        />
        {groups.map((g, gi) => (
          <span key={gi} className="reluz-otp-group" aria-hidden="true" style={{ "--g": gi, width: `${gw(g.length)}em` } as CSSProperties}>
            <span className="reluz-otp-digits">
              {g.map((i) => {
                const c = cells[i];
                const tone = c.typed ? "ink" : focus && status === "idle" && i === digits.length ? "next" : "ghost";
                return (
                  <span key={i} className="reluz-otp-slot" data-tone={tone} style={{ "--i": i } as CSSProperties}>
                    {c.out ? (
                      <span
                        key={`o${c.out.key}`}
                        className="reluz-otp-layer"
                        data-phase="out"
                        data-dir={c.dir}
                        style={{ "--d": `${c.delay}ms`, color: c.out.typed ? "var(--o-ink)" : undefined } as CSSProperties}
                      >
                        {c.out.ch}
                      </span>
                    ) : null}
                    <span
                      key={`i${c.key}`}
                      className="reluz-otp-layer"
                      data-phase="in"
                      data-dir={c.dir}
                      style={{ "--d": `${c.delay}ms` } as CSSProperties}
                    >
                      {c.ch}
                    </span>
                  </span>
                );
              })}
            </span>
            <span className="reluz-otp-badge">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6.2 10.3l2.6 2.6 5-5.3" />
              </svg>
            </span>
          </span>
        ))}
      </div>
      <div className="reluz-otp-error" id={errId} role="status">
        <div>
          <span>{errorLabel}</span>
        </div>
      </div>
      <span className="reluz-otp-sr" aria-live="polite">
        {live}
      </span>
      {resendLabel ? (
        <p className="reluz-otp-foot">
          {resendPrompt}{" "}
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              clear();
              cb.current.onResend?.();
              inputRef.current?.focus();
            }}
          >
            {resendLabel}
          </button>
        </p>
      ) : null}
    </div>
  );
}
