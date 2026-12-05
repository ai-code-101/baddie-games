"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { TopBar, Initials } from "@/components/top-bar";
import { post, usePoll } from "@/components/use-poll";
import { CATEGORIES, CATEGORY_META, RATING_MAX, type Category, type TeamScore } from "@/lib/scoring";
import type { PlayPayload } from "@/lib/views";

const CAT_COLOR: Record<Category, string> = { pitch: "var(--color-accent)", gifting: "var(--color-iris)" };

export function PlayClient({ initial }: { initial: PlayPayload }) {
  const { data, setData, error, refresh } = usePoll<PlayPayload>("/api/me", initial, 5000);
  const { me, teams, settings, ballots } = data;
  const myTeam = teams.find((t) => t.id === me.teamId)!;
  const others = useMemo(() => [...teams].filter((t) => t.id !== me.teamId).sort((a, b) => a.number - b.number), [teams, me.teamId]);

  const firstOpen = CATEGORIES.find((c) => (c === "pitch" ? settings.pitchOpen : settings.giftingOpen)) ?? "pitch";
  const [tab, setTab] = useState<Category>(firstOpen);
  const [search, setSearch] = useState("");
  const [flash, setFlash] = useState<string | null>(null);

  const isOpen = (c: Category) => (c === "pitch" ? settings.pitchOpen : settings.giftingOpen);

  async function rate(target: TeamScore, rating: number | null) {
    const prev = ballots[tab][target.id];
    // optimistic
    setData((d) => {
      const next = { ...d.ballots[tab] };
      if (rating === null) delete next[target.id];
      else next[target.id] = { rating, by: "you" };
      return { ...d, ballots: { ...d.ballots, [tab]: next } };
    });
    try {
      await post("/api/vote", { category: tab, targetTeamId: target.id, rating });
      refresh();
    } catch (e) {
      setData((d) => {
        const next = { ...d.ballots[tab] };
        if (prev) next[target.id] = prev;
        else delete next[target.id];
        return { ...d, ballots: { ...d.ballots, [tab]: next } };
      });
      setFlash(e instanceof Error ? e.message : "Couldn't save that rating");
      setTimeout(() => setFlash(null), 3500);
      refresh();
    }
  }

  const filtered = others.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      String(t.number) === q ||
      t.members.some((m) => m.name.toLowerCase().includes(q))
    );
  });
  const rated = Object.keys(ballots[tab]).length;

  return (
    <>
      <TopBar who={{ name: me.name }} logoutUrl="/api/logout" />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-32 sm:px-6 sm:pt-10 sm:pb-24">
        {error && (
          <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger">{error}</p>
        )}

        <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <TeamCard team={myTeam} meId={me.id} onRenamed={refresh} />
          <RankCard team={myTeam} teams={teams} />
        </section>

        <section className="mt-12 sm:mt-14" aria-labelledby="rate-h">
          <p className="eyebrow">Your pair’s ballot</p>
          <h2 id="rate-h" className="mt-1 font-display text-5xl font-black tracking-wide uppercase sm:text-6xl">
            Rate the room
          </h2>
          <p className="mt-2 max-w-xl text-sm text-mute">
            You and {me.buddyName.split(" ")[0]} share one ballot. Either of you can rate, and the latest rating counts.
            You can change it until the host closes the round.
          </p>

          {/* Stays pinned while scrolling the list, so switching rounds is always one tap away. */}
          <div className="sticky top-16 z-30 -mx-4 mt-6 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:bg-card/90 sm:px-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div role="tablist" aria-label="Round" className="grid grid-cols-2 rounded-full border border-line bg-field p-1 sm:flex">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    role="tab"
                    aria-selected={tab === c}
                    onClick={() => setTab(c)}
                    className={`flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors sm:py-2 ${
                      tab === c ? "bg-fg text-on-accent shadow-sm" : "text-mute hover:text-fg"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${isOpen(c) ? "animate-pulse-dot" : ""}`}
                      style={{
                        background: !isOpen(c)
                          ? "var(--color-dim)"
                          : tab === c
                            ? "var(--color-on-accent)" // stays visible on the dark selected tab
                            : CAT_COLOR[c],
                      }}
                    />
                    {CATEGORY_META[c].label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 sm:ml-auto">
                <span
                  className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[0.625rem] font-semibold tracking-wider whitespace-nowrap uppercase"
                  style={
                    isOpen(tab)
                      ? { background: CAT_COLOR[tab], color: "var(--color-on-accent)" }
                      : { background: "var(--color-tint)", color: "var(--color-mute)" }
                  }
                >
                  {isOpen(tab) ? "Voting open" : "Closed"}
                </span>
                <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-tint sm:w-28 sm:flex-none">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{ width: `${(rated / others.length) * 100}%`, background: CAT_COLOR[tab] }}
                  />
                </div>
                <span className="shrink-0 font-mono text-xs text-mute tabular">
                  {rated}/{others.length} rated
                </span>
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm text-mute">
            {isOpen(tab) ? CATEGORY_META[tab].blurb : "This round is closed. The host opens it when it’s time, so hang tight."}
          </p>

          <div className="mt-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find a pair by name or number"
              className="h-12 w-full rounded-xl border border-line bg-card px-4 text-base placeholder:text-dim focus:border-accent focus:outline-none sm:h-11 sm:max-w-sm sm:text-sm"
            />
          </div>

          <ul className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((t) => (
              <RateCard
                key={t.id}
                team={t}
                category={tab}
                open={isOpen(tab)}
                value={ballots[tab][t.id]}
                onRate={(r) => rate(t, r)}
              />
            ))}
            {filtered.length === 0 && <li className="py-10 text-sm text-dim">No pair matches “{search}”.</li>}
          </ul>
        </section>
      </main>

      {flash && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-50 sm:bottom-6 mx-auto max-w-md rounded-xl border border-accent/40 bg-raised px-4 py-3 text-center text-sm shadow-2xl animate-rise">
          {flash}
        </div>
      )}
    </>
  );
}

function TeamCard({ team, meId, onRenamed }: { team: TeamScore; meId: string; onRenamed: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(team.customName ? team.name : "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await post("/api/team", { name });
      setEditing(false);
      onRenamed();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't rename");
    } finally {
      setBusy(false);
    }
  }

  const stats = [
    { label: "Attendance", value: team.attendance, sub: `${team.members.filter((m) => m.present).length}/2 checked in`, color: "var(--color-sage)" },
    { label: "Pitch", value: team.pitch, sub: team.pitchVotes ? `★ ${team.pitchAvg!.toFixed(1)} · ${team.pitchVotes} pairs` : "Not rated yet", color: "var(--color-accent)" },
    { label: "Gifting", value: team.gifting, sub: team.giftingVotes ? `★ ${team.giftingAvg!.toFixed(1)} · ${team.giftingVotes} pairs` : "Not rated yet", color: "var(--color-iris)" },
    { label: "Bonus", value: team.bonus, sub: "From the host", color: "var(--color-dim)" },
  ];

  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      <span aria-hidden className="pointer-events-none absolute top-5 right-6 font-display text-[9rem] leading-[0.75] font-black text-fg/[0.04] select-none sm:text-[12rem]">
        {String(team.number).padStart(2, "0")}
      </span>
      <p className="eyebrow">Pair {String(team.number).padStart(2, "0")} · your team</p>

      {editing ? (
        <form onSubmit={save} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            autoFocus
            maxLength={28}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`${team.members[0].short} & ${team.members[1].short}`}
            className="h-12 min-w-0 flex-1 rounded-xl border border-accent bg-field px-4 font-display text-2xl font-bold tracking-wide uppercase focus:outline-none"
          />
          <button disabled={busy} className="h-12 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent disabled:opacity-60">
            Save
          </button>
          <button type="button" onClick={() => setEditing(false)} className="h-12 rounded-xl px-3 text-sm text-mute hover:text-fg">
            Cancel
          </button>
          <p className="w-full text-xs text-dim">{err ?? "Leave empty to go back to your first names."}</p>
        </form>
      ) : (
        <div className="mt-2 flex flex-col items-start gap-3 sm:flex-row">
          <h1 className="font-display text-[2.75rem] leading-[0.9] font-black tracking-wide break-words uppercase sm:text-7xl">{team.name}</h1>
          <button
            onClick={() => {
              setName(team.customName ? team.name : "");
              setEditing(true);
            }}
            className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs text-mute sm:mt-2 sm:py-1 transition-colors hover:border-fg hover:text-fg"
          >
            {team.customName ? "Rename" : "Name your team"}
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 sm:mt-5">
        {team.members.map((m) => (
          <span key={m.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-field py-1 pr-3.5 pl-1 text-sm">
            <Initials name={m.name} hot={m.id === meId} />
            {m.name}
            {m.id === meId && <span className="text-xs text-dim">(you)</span>}
            <span
              className={`ml-1 size-2 rounded-full ${m.present ? "bg-sage" : "bg-tint ring-1 ring-line-strong"}`}
              title={m.present ? "Checked in" : "Not checked in yet"}
            />
          </span>
        ))}
      </div>

      <dl className="mt-6 grid grid-cols-2 sm:mt-8 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-card p-3.5 sm:p-4">
            <dt className="flex items-center gap-1.5 text-xs text-mute">
              <span className="size-1.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </dt>
            <dd className="mt-1.5 font-display text-3xl font-bold tabular sm:mt-2 sm:text-4xl">{s.value}</dd>
            <dd className="mt-0.5 truncate font-mono text-[0.6875rem] text-dim">{s.sub}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function RankCard({ team, teams }: { team: TeamScore; teams: TeamScore[] }) {
  const ahead = teams.filter((t) => t.total > team.total).at(-1);
  const behind = teams.find((t) => t.total < team.total);
  const medal = team.rank === 1 ? "text-gold" : team.rank === 2 ? "text-silver" : team.rank === 3 ? "text-bronze" : "text-fg";

  return (
    <div className="panel relative flex flex-col overflow-hidden p-5 sm:p-8">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-tint/50 to-transparent" />
      <div className="flex items-center justify-between">
        <p className="eyebrow">Standing</p>
        <Link href="/leaderboard" className="text-xs text-mute underline-offset-4 hover:text-fg hover:underline">
          Full board →
        </Link>
      </div>
      <div className="mt-2 flex items-end justify-between gap-4 lg:flex-col lg:items-start lg:justify-start">
        <div className="flex items-end gap-3">
          <span className={`font-display text-[5.5rem] leading-[0.8] font-black tabular sm:text-[7.5rem] ${medal}`}>
            <span className="align-top text-4xl text-dim sm:text-5xl">#</span>
            {team.rank}
          </span>
          <span className="pb-2 font-mono text-sm text-dim sm:pb-3">of {teams.length}</span>
        </div>
        <div className="flex items-baseline gap-2 pb-1 lg:mt-6 lg:pb-0">
          <span className="font-display text-4xl font-bold tabular sm:text-5xl">{team.total}</span>
          <span className="text-sm text-mute">points</span>
        </div>
      </div>
      <p className="relative mt-auto pt-5 text-sm text-mute sm:pt-6">
        {team.total === 0 && !ahead ? (
          "The board is waiting for the first points. Get checked in at the door."
        ) : ahead ? (
          <>
            <span className="text-fg">{ahead.total - team.total} pts</span> behind {ahead.name} (#{ahead.rank}).
          </>
        ) : behind ? (
          <>
            Leading the room by <span className="text-gold">{team.total - behind.total} pts</span>. Hold on to it.
          </>
        ) : (
          "Level with everyone. Anything can happen."
        )}
      </p>
    </div>
  );
}

function RateCard({
  team,
  category,
  open,
  value,
  onRate,
}: {
  team: TeamScore;
  category: Category;
  open: boolean;
  value?: { rating: number; by: string };
  onRate: (r: number | null) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const color = CAT_COLOR[category];
  const shown = hover ?? value?.rating ?? 0;
  const scale = CATEGORY_META[category].scale;

  return (
    <li
      className={`group panel relative flex min-w-0 flex-col p-4 transition-colors ${value ? "border-line-strong" : ""} ${
        open ? "" : "opacity-75"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="font-display text-3xl leading-none font-black text-dim tabular">
          {String(team.number).padStart(2, "0")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl leading-tight font-bold tracking-wide uppercase">{team.name}</p>
          <p className="truncate text-xs text-mute">{team.members.map((m) => m.name).join(" · ")}</p>
        </div>
        {value && (
          <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 font-mono text-[0.625rem] text-mute">
            by {value.by}
          </span>
        )}
      </div>

      <div className="mt-3 flex gap-1.5 sm:mt-4" onPointerLeave={() => setHover(null)} role="radiogroup" aria-label={`${CATEGORY_META[category].verb}: ${team.name}`}>
        {Array.from({ length: RATING_MAX }, (_, i) => i + 1).map((n) => {
          const on = n <= shown;
          return (
            <button
              key={n}
              role="radio"
              aria-checked={value?.rating === n}
              aria-label={`${n} – ${scale[n - 1]}`}
              disabled={!open}
              onPointerEnter={(e) => open && e.pointerType === "mouse" && setHover(n)}
              onClick={() => {
                setHover(null);
                onRate(value?.rating === n ? null : n);
              }}
              className="h-12 flex-1 rounded-lg border font-display text-lg font-bold sm:h-11 transition-all duration-150 enabled:active:scale-95 disabled:cursor-not-allowed"
              style={
                on
                  ? { background: color, borderColor: color, color: "var(--color-on-accent)" }
                  : { background: "var(--color-field)", borderColor: "var(--color-line)", color: "var(--color-dim)" }
              }
            >
              {n}
            </button>
          );
        })}
      </div>
      <p className="mt-2 h-4 font-mono text-[0.6875rem] tracking-wide text-mute">
        {shown ? (
          <>
            <span style={{ color }}>{scale[shown - 1]}</span>
            {hover === null && value && <span className="text-dim"> · tap again to clear</span>}
          </>
        ) : open ? (
          <span className="text-dim">Not rated yet</span>
        ) : null}
      </p>
    </li>
  );
}
