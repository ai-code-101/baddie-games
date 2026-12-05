import type { TeamScore } from "@/lib/scoring";

export const SEGMENTS = [
  { key: "attendance", label: "Attendance", color: "var(--color-mint)" },
  { key: "pitch", label: "Pitch", color: "var(--color-flare)" },
  { key: "gifting", label: "Gifting", color: "var(--color-lilac)" },
  { key: "bonus", label: "Bonus", color: "var(--color-cream)" },
] as const;

/** Stacked bar of where a team's points came from, scaled to the leader. */
export function ScoreBar({ team, max }: { team: TeamScore; max: number }) {
  const scale = max > 0 ? 100 / max : 0;
  return (
    <div className="flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-ink-4/70">
      {SEGMENTS.map((s) => {
        const v = Math.max(0, team[s.key]);
        if (!v) return null;
        return (
          <span
            key={s.key}
            className="h-full rounded-[2px] transition-[width] duration-700 ease-out first:rounded-l-full last:rounded-r-full"
            style={{ width: `${v * scale}%`, background: s.color }}
            title={`${s.label}: ${v}`}
          />
        );
      })}
    </div>
  );
}

export function Legend({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${className}`}>
      {SEGMENTS.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] tracking-wider text-mute uppercase">
          <span className="size-2 rounded-full" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}
