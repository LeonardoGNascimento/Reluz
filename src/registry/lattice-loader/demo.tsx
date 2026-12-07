"use client";

import { LatticeLoader, type LatticeLoaderProps } from "./lattice-loader";

/** Os selects do playground entregam texto; a grade precisa de número. */
export function Demo(props: LatticeLoaderProps) {
  const grid = Number(props.grid) === 4 ? 4 : 3;
  return (
    <div className="flex min-h-[200px] w-full items-center justify-center p-6">
      <LatticeLoader {...props} grid={grid} />
    </div>
  );
}
