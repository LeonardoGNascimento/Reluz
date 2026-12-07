/** Destaque leve para o trecho de uso, que muda com os controles (sem carregar o shiki no cliente). */
const TOKEN =
  /(\/\*[\s\S]*?\*\/|\/\/.*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b(?:import|export|from|function|return|const|let|true|false|null|undefined)\b)|(<\/?[A-Za-z][\w.]*)|(\b[A-Za-z][\w-]*)(?==)|(\b\d[\d.]*\b)|([{}()[\];,=<>/:])/g;

export function UsageCode({ code }: { code: string }) {
  const out: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(code.slice(last, at));
    const [text, comment, str, kw, tag, attr, num] = m;
    const cls = comment ? "tok-dim italic" : str || num ? "tok-acc" : kw ? "tok-dim" : tag ? "tok-fg font-medium" : attr ? "text-muted" : "tok-dim";
    out.push(
      <span key={i++} className={cls}>
        {text}
      </span>,
    );
    last = at + text.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return (
    <pre className="thin-scroll overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-[1.75] text-fg md:px-5 md:text-[13px]">
      <code>{out}</code>
    </pre>
  );
}
