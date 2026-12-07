"use client";

import { useEffect, useRef } from "react";
import {
  OdometerOtp,
  type OdometerOtpHandle,
  type OdometerOtpProps,
} from "./odometer-otp";

type DemoProps = Omit<OdometerOtpProps, "groupSize" | "length"> & {
  auto?: boolean;
  groupSize?: number | string;
  length?: number | string;
};

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export function Demo({
  auto = true,
  expected = "482916",
  groupSize = 3,
  length = 6,
  ...rest
}: DemoProps) {
  const ref = useRef<OdometerOtpHandle>(null);
  const n = Math.max(1, Number(length) || 6);
  const code = expected || undefined;

  useEffect(() => {
    if (!auto) return;
    let alive = true;
    const handle = ref.current;
    const right = code ?? "482916".padEnd(n, "7");
    const wrong =
      "331342".padEnd(n, "0").slice(0, n) === right
        ? "000000".slice(0, n)
        : "331342".padEnd(n, "0").slice(0, n);
    (async () => {
      await wait(700);
      ref.current?.focus();
      while (alive) {
        await ref.current?.type(wrong);
        await wait(4200);
        if (!alive) break;
        await ref.current?.type(right.slice(0, n));
        await wait(3800);
        if (!alive) break;
        ref.current?.clear();
        await wait(900);
      }
    })();
    return () => {
      alive = false;
      handle?.clear();
    };
  }, [auto, code, n]);

  return (
    <div className="reluz-otp-demo">
      <style>{`@media (max-width:640px){.reluz-otp-demo{zoom:.76}}`}</style>
      <OdometerOtp
        ref={ref}
        {...rest}
        length={n}
        groupSize={Number(groupSize) || 3}
        expected={
          code ?? (auto ? "482916".padEnd(n, "7").slice(0, n) : undefined)
        }
      />
    </div>
  );
}
