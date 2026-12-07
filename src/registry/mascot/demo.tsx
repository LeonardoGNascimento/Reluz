"use client";

import { Mascot, MascotGroup, type MascotMember, type MascotProps } from "./mascot";

const TEAM: (MascotMember & { size?: number })[] = [
  { name: "Atlas", shape: "bolha", color: "#f08a24", eyes: "ovais", mood: "think", badge: "brilho" },
  { name: "Forge", shape: "pilula", color: "#3ecf8e", eyes: "tracos", mood: "work", badge: "asterisco" },
  { name: "Pulse", shape: "bolha", color: "#8b5cf6", eyes: "tracos", mood: "idle", badge: "espiral" },
  { name: "Scout", shape: "nuvem", color: "#3b93f0", eyes: "ovais", mood: "talk", badge: "cubo" },
];

export function Demo(props: MascotProps) {
  return (
    <div className="flex flex-col items-center gap-10 sm:gap-14">
      <Mascot {...props} label="Mascote" />
      <div className="flex flex-wrap items-end justify-center gap-5 sm:gap-7">
        {TEAM.map((m) => (
          <div key={m.name} className="flex flex-col items-center gap-2.5">
            <Mascot shape={m.shape} color={m.color} eyes={m.eyes} mood={m.mood} badge={m.badge} size={50} label={m.name} />
            <span className="text-[12px] font-semibold text-muted">{m.name}</span>
          </div>
        ))}
        <div className="flex flex-col items-center gap-2.5">
          <MascotGroup members={TEAM} size={50} typing />
          <span className="text-[12px] font-semibold text-muted">equipe</span>
        </div>
      </div>
    </div>
  );
}
