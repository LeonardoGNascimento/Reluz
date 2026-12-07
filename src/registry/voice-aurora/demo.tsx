"use client";

import { useEffect, useRef, useState } from "react";
import { VoiceAsk, VoiceAurora, VoiceRecorder, type VoiceAuroraProps } from "./voice-aurora";

/** Os três componentes juntos, encolhidos para caber no palco quando ele é menor que a cena. */
export function Demo(props: VoiceAuroraProps) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [size, setSize] = useState<[number, number] | null>(null);

  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    const stage = o?.parentElement;
    if (!o || !i || !stage) return;
    const fit = () => {
      const cs = getComputedStyle(stage);
      const aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 24;
      const ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 24;
      const s = Math.min(1, aw / i.offsetWidth, ah / i.offsetHeight);
      setScale(s > 0 ? s : 1);
      setSize([i.offsetWidth, i.offsetHeight]);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={outer} style={{ position: "relative", flex: "none", width: size ? size[0] * scale : undefined, height: size ? size[1] * scale : undefined }}>
      <div ref={inner} style={{ position: "absolute", left: 0, top: 0, transform: `scale(${scale})`, transformOrigin: "0 0", display: "grid", justifyItems: "center", gap: 36, padding: "24px 0", width: "max-content" }}>
        <VoiceAurora {...props} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 32 }}>
          <VoiceRecorder level={props.level} />
          <VoiceAsk level={props.level} />
        </div>
      </div>
    </div>
  );
}
