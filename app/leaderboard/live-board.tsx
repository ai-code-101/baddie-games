"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { TopBar } from "@/components/top-bar";
import { Legend, ScoreBar } from "@/components/score-bar";
import { usePoll } from "@/components/use-poll";
import type { TeamScore } from "@/lib/scoring";
import type { BoardPayload } from "@/lib/views";

const MEDAL = ["var(--color-gold)", "var(--color-silver)", "var(--color-bronze)"];

export function LiveBoard({ initial, me }: { initial: BoardPayload; me: { name: string; teamId: string } | null }) {
  const { data, error } = usePoll<BoardPayload>("/api/leaderboard", initial, 4000);
  const { teams } = data;

  // Track movement between polls so the room can see who just climbed.
  const [prevTeams, setPrevTeams] = useState(teams);
  const [moves, setMoves] = useState<Map<string, number>>(new Map());
  if (teams !== prevTeams) {
    const before = new Map(prevTeams.map((t) => [t.id, t.rank]));
    const next = new Map<string, number>();
    for (const t of teams) {
      const b = before.get(t.id);
      if (b !== undefined && b !== t.rank) next.set(t.id, b - t.rank);
    }
    setPrevTeams(teams);
    if (next.size) setMoves(next);
  }
  useEffect(() => {
    if (!moves.size) return;
    const id = setTimeout(() => setMoves(new Map()), 6000);
    return () => clearTimeout(id);
  }, [moves]);

  const max = Math.max(1, ...teams.map((t) => t.total));
  const started = teams.some((t) => t.total !== 0);
  const podium = teams.slice(0, 3);
  const rest = teams.slice(3);
  const checkedIn = teams.reduce((n, t) => n + t.members.filter((m) => m.present).length, 0);
  const people = teams.length * 2;

  return (
    <>
      <TopBar who={me ? { name: me.name } : null} logoutUrl={me ? "/api/logout" : undefined} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-32 sm:px-6 sm:pt-12 sm:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 animate-pulse-dot rounded-full bg-accent" />
              Live · <Clock at={data.at} />
            </p>
            <h1 className="mt-3 font-display text-[clamp(3.5rem,9vw,7.5rem)] leading-[0.85] font-black tracking-wide uppercase">
              The <span className="outline-text">Standings</span>
            </h1>
          </div>
          <div className="flex w-full justify-between gap-4 sm:w-auto sm:justify-start sm:gap-10">
            <Stat label="Checked in" value={`${checkedIn}`} sub={`of ${people}`} />
            <Stat label="Pitch" value={data.settings.pitchOpen ? "Open" : "Closed"} hot={data.settings.pitchOpen} />
            <Stat label="Gifting" value={data.settings.giftingOpen ? "Open" : "Closed"} hot={data.settings.giftingOpen} />
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-danger">Reconnecting… ({error})</p>}

        {!started && (
          <div className="mt-10 rounded-2xl border border-dashed border-line-strong px-6 py-5 text-mute">
            <span className="text-fg">The board wakes up with the first check-in.</span> Doors open, buddies in,
            and the pairs start moving.
          </div>
        )}

        <LayoutGroup>
          {/* Podium: 2 · 1 · 3 */}
          <section className="mt-8 grid grid-cols-3 items-end gap-2 sm:mt-10 sm:gap-4" aria-label="Top three">
            {[1, 0, 2].map((idx) => {
              const t = podium[idx];
              if (!t) return <div key={idx} />;
              return <PodiumCard key={t.id} team={t} place={idx} mine={me?.teamId === t.id} move={moves.get(t.id)} />;
            })}
          </section>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="eyebrow">Rank 4 – {teams.length}</p>
            <Legend />
          </div>

          <ol className="mt-2">
            <AnimatePresence initial={false}>
              {rest.map((t) => (
                <motion.li
                  layout="position"
                  layoutId={t.id}
                  key={t.id}
                  transition={{ type: "spring", stiffness: 380, damping: 36 }}
                  className={`grid grid-cols-[3rem_1fr_auto] items-center gap-3 border-b border-line py-3.5 sm:grid-cols-[4.5rem_minmax(0,1.1fr)_minmax(0,1fr)_6rem] sm:gap-6 ${
                    me?.teamId === t.id ? "-mx-3 rounded-xl border-transparent bg-accent/[0.08] px-3 ring-1 ring-accent/40" : ""
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-display text-3xl font-black text-mute tabular sm:text-4xl">
                    {t.rank}
                    <Move delta={moves.get(t.id)} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-xl font-bold tracking-wide uppercase sm:text-2xl">
                      {t.name}
                      {me?.teamId === t.id && <span className="ml-2 align-middle font-mono text-[0.625rem] text-accent">YOU</span>}
                    </p>
                    <p className="truncate text-xs text-dim">
                      Pair {String(t.number).padStart(2, "0")} · {t.members.map((m) => m.name).join(" & ")}
                    </p>
                    <div className="mt-2 sm:hidden">
                      <ScoreBar team={t} max={max} />
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <ScoreBar team={t} max={max} />
                    <p className="mt-1.5 font-mono text-[0.625rem] tracking-wide text-dim">
                      {t.attendance} att · {t.pitch} pitch · {t.gifting} gift{t.bonus ? ` · ${t.bonus > 0 ? "+" : ""}${t.bonus} bonus` : ""}
                    </p>
                  </div>
                  <span className="text-right font-display text-3xl font-bold tabular sm:text-4xl">{t.total}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        </LayoutGroup>
      </main>
    </>
  );
}

function PodiumCard({ team, place, mine, move }: { team: TeamScore; place: number; mine: boolean; move?: number }) {
  const heights = ["h-40 sm:h-72", "h-32 sm:h-56", "h-28 sm:h-48"];
  const color = MEDAL[place];
  return (
    <motion.div layout="position" layoutId={team.id} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="flex flex-col">
      <div className="mb-3 px-1 text-center">
        <p className="line-clamp-2 font-display text-[0.95rem] leading-[1.05] font-extrabold tracking-wide break-words uppercase sm:text-3xl">
          {team.name}
        </p>
        <p className="mt-1 hidden truncate text-xs text-mute sm:block">{team.members.map((m) => m.name).join(" & ")}</p>
        {mine && <p className="mt-1 font-mono text-[0.625rem] text-accent">YOUR PAIR</p>}
      </div>
      <div
        className={`relative flex flex-col items-center justify-start overflow-hidden rounded-t-2xl border border-b-0 pt-4 ${heights[place]}`}
        style={{
          borderColor: `color-mix(in oklab, ${color} 45%, transparent)`,
          background: `linear-gradient(180deg, color-mix(in oklab, ${color} 22%, transparent), color-mix(in oklab, ${color} 4%, transparent) 70%)`,
        }}
      >
        <span className="absolute inset-x-0 top-0 h-px" style={{ background: color }} />
        <span className="font-display text-5xl leading-none font-black sm:text-8xl" style={{ color }}>
          {team.rank}
        </span>
        <span className="mt-1 font-display text-2xl font-bold tabular sm:mt-2 sm:text-4xl">{team.total}</span>
        <span className="font-mono text-[0.625rem] tracking-widest text-mute uppercase">points</span>
        {move ? (
          <span className="mt-2">
            <Move delta={move} />
          </span>
        ) : null}
      </div>
    </motion.div>
  );
}

function Move({ delta }: { delta?: number }) {
  if (!delta) return null;
  const up = delta > 0;
  return (
    <motion.span
      initial={{ opacity: 0, y: up ? 6 : -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`font-mono text-[0.6875rem] font-semibold ${up ? "text-sage" : "text-danger"}`}
      aria-label={up ? `up ${delta}` : `down ${-delta}`}
    >
      {up ? "▲" : "▼"}
      {Math.abs(delta)}
    </motion.span>
  );
}

function Stat({ label, value, sub, hot }: { label: string; value: string; sub?: string; hot?: boolean }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p className={`mt-1 font-display text-3xl font-bold tabular sm:text-4xl ${hot ? "text-accent" : ""}`}>
        {value}
        {sub && <span className="ml-1.5 font-mono text-xs font-normal text-dim">{sub}</span>}
      </p>
    </div>
  );
}

function Clock({ at }: { at: number }) {
  const [now, setNow] = useState(at);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const secs = Math.max(0, Math.round((now - at) / 1000));
  return <span className="tabular">{secs < 3 ? "just updated" : `updated ${secs}s ago`}</span>;
}
