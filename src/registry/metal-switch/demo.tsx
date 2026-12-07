"use client";

import { MetalSwitch, type MetalSwitchProps } from "./metal-switch";

export function Demo(props: MetalSwitchProps) {
  return <MetalSwitch defaultChecked {...props} />;
}
