"use client";

import { useState } from "react";
import { ShowcasePointer, type CursorConfig, type CursorPress, type ShowcasePointerProps } from "./showcase-pointer";

const CSS = `
.lspd{--ink:var(--fg,#18181b);--ground:var(--panel,#fff);--muted:color-mix(in srgb,var(--ink) 58%,transparent);--line:color-mix(in srgb,var(--ink) 12%,transparent);--surface:color-mix(in srgb,var(--ink) 2%,var(--ground));--sunken:color-mix(in srgb,var(--ink) 5%,var(--ground));--hover:color-mix(in srgb,var(--ink) 9%,var(--ground));--shadow:0 2px 8px #0000000a;container-type:inline-size;overflow:hidden;background:var(--ground);color:var(--ink);font-family:Inter,"Inter Variable",ui-sans-serif,system-ui,sans-serif;font-size:13px;line-height:1.45;-webkit-font-smoothing:antialiased}
.lspd-scatter{position:relative;width:100%;height:100%}
.lspd-spot{position:absolute;box-sizing:border-box;display:grid;gap:16px;padding:18px;border:1px solid var(--line);border-radius:18px;background:var(--surface);box-shadow:var(--shadow)}
.lspd-spot p{margin:0}
.lspd-spot.is-button{width:min(280px,38%);top:34%;left:5%}
.lspd-spot.is-switch{gap:14px;width:min(270px,38%);top:9%;right:11%}
.lspd-spot.is-comments{gap:14px;width:min(330px,42%);top:58%;left:47%}
.lspd-title{font-size:14px;font-weight:500;letter-spacing:-.01em}
.lspd-muted{color:var(--muted);font-size:12px}
.lspd-head,.lspd-row{display:flex;align-items:center;gap:12px}
.lspd-row{justify-content:space-between}
.lspd-thumb{flex:0 0 auto;width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,color-mix(in srgb,var(--ink) 80%,var(--ground)),color-mix(in srgb,var(--ink) 40%,var(--ground)))}
:where(.lspd) :is(button,input){font:inherit;color:inherit}
.lspd-btn{width:100%;height:40px;padding:0 16px;border:1px solid var(--ink);border-radius:999px;background:var(--ink);color:var(--ground);font-size:13px;font-weight:500;cursor:pointer;transition:background .16s ease-out,transform .16s cubic-bezier(.2,.8,.2,1)}
.lspd-btn:hover,.lspd-btn[data-cursor-hover]{background:color-mix(in srgb,var(--ink) 86%,var(--ground))}
.lspd-btn:active,.lspd-btn[data-cursor-press]{transform:scale(.97)}
.lspd-switch{position:relative;flex:0 0 auto;width:42px;height:24px;padding:0;border:0;border-radius:999px;background:var(--hover);cursor:pointer;transition:background .2s ease-out}
.lspd-switch:hover,.lspd-switch[data-cursor-hover]{background:color-mix(in srgb,var(--ink) 16%,var(--ground))}
.lspd-switch[aria-checked="true"]{background:var(--ink)}
.lspd-switch span{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:var(--ground);box-shadow:0 1px 3px #00000038;transition:transform .26s cubic-bezier(.34,1.56,.64,1)}
.lspd-switch[aria-checked="true"] span{transform:translateX(18px)}
.lspd-social{display:flex;gap:8px}
.lspd-like{display:inline-flex;flex:0 0 auto;align-items:center;gap:6px;height:36px;padding:0 13px;border:1px solid var(--line);border-radius:999px;background:var(--ground);box-shadow:var(--shadow);font-size:12.5px;font-variant-numeric:tabular-nums;cursor:pointer;transition:background .16s ease-out,transform .16s cubic-bezier(.2,.8,.2,1)}
.lspd-like svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;transition:fill .2s ease-out,color .2s ease-out,transform .36s cubic-bezier(.34,1.56,.64,1)}
.lspd-like:hover,.lspd-like[data-cursor-hover]{background:var(--sunken)}
.lspd-like:active,.lspd-like[data-cursor-press]{transform:scale(.94)}
.lspd-like[data-liked] svg{color:#f24e9c;fill:currentColor;transform:scale(1.12)}
.lspd-form{display:flex;flex:1 1 0;min-width:0;box-sizing:border-box;height:36px;margin:0;border:1px solid var(--line);border-radius:999px;background:var(--ground);box-shadow:var(--shadow);transition:border-color .16s ease-out}
.lspd-form:has(input:focus-visible),.lspd-form:has(input[data-cursor-focus]){border-color:var(--lspd-c,#14ae5c)}
.lspd-form input{flex:1 1 0;min-width:0;padding:0 4px 0 14px;border:0;outline:0;background:none;font-size:12.5px}
.lspd-form input::placeholder{color:var(--muted)}
.lspd-send{display:grid;flex:0 0 auto;place-items:center;width:28px;height:28px;margin:3px;padding:0;border:0;border-radius:50%;background:var(--ink);color:var(--ground);cursor:pointer;transition:transform .16s cubic-bezier(.2,.8,.2,1)}
.lspd-send:hover,.lspd-send[data-cursor-hover]{transform:scale(1.06)}
.lspd-send:active,.lspd-send[data-cursor-press]{transform:scale(.92)}
.lspd-send svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lspd-comment{padding:8px 12px;border-radius:12px;background:var(--sunken);font-size:12.5px;animation:lspd-in .42s cubic-bezier(.2,.8,.2,1)}
.lspd-comment b{font-weight:500;color:var(--lspd-c,#14ae5c)}
@keyframes lspd-in{from{opacity:0;transform:translateY(6px)}}
@container (max-width:560px){
  .lspd{font-size:12px}
  .lspd-spot{gap:9px;padding:10px;border-radius:14px}
  .lspd-spot.is-button{width:50%;left:3%;top:5%}
  .lspd-spot.is-switch{gap:8px;width:44%;right:3%;top:5%}
  .lspd-spot.is-switch .lspd-muted{display:none}
  .lspd-spot.is-comments{gap:8px;width:94%;left:3%;top:56%}
  .lspd-head,.lspd-row{gap:8px}
  .lspd-thumb{width:26px;height:26px;border-radius:8px}
  .lspd-title{font-size:12.5px}
  .lspd-muted{font-size:10.5px}
  .lspd-btn{height:30px;font-size:12px}
  .lspd-like,.lspd-form{height:30px}
  .lspd-send{width:22px;height:22px;margin:3px}
  .lspd-like{padding:0 10px}
  .lspd-comment{padding:6px 10px;font-size:11.5px}
}
@media (prefers-reduced-motion:reduce){
  .lspd-btn,.lspd-switch,.lspd-switch span,.lspd-like,.lspd-like svg,.lspd-send,.lspd-comment{transition:none;animation:none}
}
`;

const SEL = {
  start: '[data-demo="start"]',
  sw: '[data-demo="switch"]',
  like: '[data-demo="like"]',
  input: '[data-demo="comment"]',
  send: '[data-demo="send"]',
};

const DEFAULTS: CursorConfig[] = [
  {
    id: "kubai",
    name: "Kubai",
    color: "#0d99ff",
    start: { x: "16.3%", y: "72.6%" },
    script: [
      { action: "wait", duration: 1030 },
      { action: "hover", target: SEL.start },
      { action: "wait", duration: 720 },
      { action: "click", target: SEL.start },
      { action: "say", text: "Ficou ótimo, vamos lançar hoje!", duration: 2800, at: { x: "22%", y: "75%" } },
      { action: "wait", duration: 4150 },
    ],
  },
  {
    id: "mara",
    name: "Mara",
    color: "#f24e9c",
    start: { x: "50.4%", y: "44.6%" },
    script: [
      { action: "wait", duration: 1850 },
      { action: "click", target: SEL.sw },
      { action: "say", text: "Ligado", duration: 1430, at: { x: "54%", y: "46%" } },
      { action: "wait", duration: 5494 },
    ],
  },
  {
    id: "theo",
    name: "Theo",
    color: "#14ae5c",
    start: { x: "89%", y: "81%" },
    script: [
      { action: "wait", duration: 2430 },
      { action: "click", target: SEL.like },
      { action: "wait", duration: 510 },
      { action: "hover", target: SEL.input },
      { action: "type", target: SEL.input, text: "Lançamos hoje?" },
      { action: "wait", duration: 280 },
      { action: "click", target: SEL.send },
      { action: "say", text: "Enviado", duration: 1430, at: { x: "87%", y: "77%" } },
      { action: "wait", duration: 936 },
    ],
  },
];

export type DemoProps = ShowcasePointerProps;

export function Demo({ cursors, className, style, onCursorPress, onCycle, ...rest }: DemoProps) {
  const [started, setStarted] = useState(false);
  const [on, setOn] = useState(false);
  const [liked, setLiked] = useState(false);
  const [value, setValue] = useState("");
  const [comment, setComment] = useState<string | null>(null);

  const merged = DEFAULTS.map((d, i) => ({ ...d, ...(cursors?.[i] ?? {}), script: cursors?.[i]?.script ?? d.script }));
  const theo = merged[2];

  const submit = () => {
    const v = value.trim();
    if (!v) return;
    setComment(v);
    setValue("");
  };

  const press = (p: CursorPress) => {
    const which = (p.target.closest("[data-demo]") as HTMLElement | null)?.dataset.demo;
    if (which === "start") setStarted(true);
    else if (which === "switch") setOn((v) => !v);
    else if (which === "like") setLiked((v) => !v);
    else if (which === "send") submit();
    onCursorPress?.(p);
  };

  const cycle = () => {
    setStarted(false);
    setOn(false);
    setLiked(false);
    setValue("");
    setComment(null);
    onCycle?.();
  };

  return (
    <ShowcasePointer
      {...rest}
      cursors={merged}
      onCursorPress={press}
      onCycle={cycle}
      className={["lspd", className].filter(Boolean).join(" ")}
      style={{ ["--lspd-c" as string]: theo.color, ...style }}
    >
      <style>{CSS}</style>
      <div className="lspd-scatter">
        <div className="lspd-spot is-button">
          <div className="lspd-head">
            <span className="lspd-thumb" aria-hidden />
            <div>
              <p className="lspd-title">Kit inicial</p>
              <p className="lspd-muted">12 componentes prontos</p>
            </div>
          </div>
          <button type="button" className="lspd-btn" data-demo="start" onClick={() => setStarted(true)}>
            {started ? "Iniciado ✓" : "Começar"}
          </button>
        </div>

        <div className="lspd-spot is-switch">
          <p className="lspd-title">Ajustes</p>
          <div className="lspd-row">
            <div>
              <p>Notificações</p>
              <p className="lspd-muted">Novidades da sua equipe</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label="Notificações"
              className="lspd-switch"
              data-demo="switch"
              onClick={() => setOn((v) => !v)}
            >
              <span />
            </button>
          </div>
        </div>

        <div className="lspd-spot is-comments">
          <p className="lspd-title">Capa da página inicial</p>
          <div className="lspd-social">
            <button
              type="button"
              className="lspd-like"
              data-demo="like"
              data-liked={liked ? "" : undefined}
              onClick={() => setLiked((v) => !v)}
            >
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
              </svg>
              {liked ? 13 : 12}
            </button>
            <form
              className="lspd-form"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <input
                data-demo="comment"
                aria-label="Comentário"
                placeholder="Adicione um comentário"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <button type="submit" className="lspd-send" data-demo="send" aria-label="Enviar">
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M5 12h13M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>
          </div>
          {comment ? (
            <p className="lspd-comment">
              <b>{theo.name}</b> {comment}
            </p>
          ) : null}
        </div>
      </div>
    </ShowcasePointer>
  );
}
