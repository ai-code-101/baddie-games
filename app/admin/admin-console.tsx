"use client";

import { useMemo, useState } from "react";
import { TopBar } from "@/components/top-bar";
import { post, usePoll } from "@/components/use-poll";
import { CATEGORIES, CATEGORY_META, type Category } from "@/lib/scoring";
import type { AdminPayload } from "@/lib/views";

type Tab = "checkin" | "voting" | "bonus";
const TABS: { id: Tab; label: string }[] = [
  { id: "checkin", label: "Check-in" },
  { id: "voting", label: "Voting rounds" },
  { id: "bonus", label: "Bonus points" },
];

export function AdminConsole({ initial }: { initial: AdminPayload }) {
  const { data, setData, error, refresh } = usePoll<AdminPayload>("/api/admin/state", initial, 6000);
  const [tab, setTab] = useState<Tab>("checkin");
  const [toast, setToast] = useState<string | null>(null);

  function say(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  const checkedIn = data.teams.reduce((n, t) => n + t.members.filter((m) => m.present).length, 0);
  const people = data.teams.length * 2;

  return (
    <>
      <TopBar who={{ name: "Host Admin", label: "Host" }} logoutUrl="/api/admin/logout" nav={false} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-24 sm:px-6">
        <p className="eyebrow">Host console</p>
        <h1 className="mt-1 font-display text-5xl font-black tracking-wide uppercase sm:text-6xl">Run the night</h1>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi label="Checked in" value={`${checkedIn}`} sub={`/ ${people}`} pct={checkedIn / people} color="var(--color-mint)" />
          <Kpi label="Pitch ratings" value={`${data.ballotsCast.pitch}`} sub={data.settings.pitchOpen ? "open" : "closed"} color="var(--color-flare)" />
          <Kpi label="Gift ratings" value={`${data.ballotsCast.gifting}`} sub={data.settings.giftingOpen ? "open" : "closed"} color="var(--color-lilac)" />
          <Kpi label="Leader" value={data.teams[0]?.total ? data.teams[0].name : "—"} sub={data.teams[0]?.total ? `${data.teams[0].total} pts` : ""} small />
        </div>

        {error && <p className="mt-4 text-sm text-flare-soft">{error}</p>}

        <div role="tablist" className="sticky top-16 z-30 -mx-4 mt-8 flex gap-1 border-b border-line bg-ink/80 px-4 backdrop-blur-xl sm:mx-0 sm:px-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`relative px-4 py-3 text-sm transition-colors ${tab === t.id ? "text-cream" : "text-dim hover:text-mute"}`}
            >
              {t.label}
              {tab === t.id && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-flare" />}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === "checkin" && <CheckIn data={data} setData={setData} refresh={refresh} say={say} />}
          {tab === "voting" && <Voting data={data} refresh={refresh} say={say} />}
          {tab === "bonus" && <Bonus data={data} refresh={refresh} say={say} />}
        </div>
      </main>
      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-6 z-50 mx-auto max-w-sm rounded-xl border border-line-strong bg-ink-3 px-4 py-3 text-center text-sm shadow-2xl animate-rise">
          {toast}
        </div>
      )}
    </>
  );
}

function Kpi({ label, value, sub, pct, color, small }: { label: string; value: string; sub?: string; pct?: number; color?: string; small?: boolean }) {
  return (
    <div className="panel p-4">
      <p className="flex items-center gap-1.5 text-xs text-mute">
        {color && <span className="size-1.5 rounded-full" style={{ background: color }} />}
        {label}
      </p>
      <p className={`mt-2 truncate font-display font-bold tabular ${small ? "text-2xl uppercase" : "text-4xl"}`}>
        {value}
        {sub && <span className="ml-1.5 font-mono text-xs font-normal text-dim normal-case">{sub}</span>}
      </p>
      {pct !== undefined && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-ink-4">
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct * 100}%`, background: color }} />
        </div>
      )}
    </div>
  );
}

type Sub = {
  data: AdminPayload;
  refresh: () => Promise<void>;
  say: (m: string) => void;
};

function CheckIn({ data, setData, refresh, say }: Sub & { setData: React.Dispatch<React.SetStateAction<AdminPayload>> }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "missing" | "in">("all");
  const teams = useMemo(() => [...data.teams].sort((a, b) => a.number - b.number), [data.teams]);

  const shown = teams.filter((t) => {
    const s = q.trim().toLowerCase();
    const hit = !s || t.name.toLowerCase().includes(s) || String(t.number) === s || t.members.some((m) => m.name.toLowerCase().includes(s));
    const n = t.members.filter((m) => m.present).length;
    const f = filter === "all" || (filter === "missing" ? n < 2 : n > 0);
    return hit && f;
  });

  async function toggle(memberId: string, present: boolean) {
    setData((d) => ({
      ...d,
      teams: d.teams.map((t) => ({ ...t, members: t.members.map((m) => (m.id === memberId ? { ...m, present } : m)) })),
    }));
    try {
      await post("/api/admin/attendance", { memberId, present });
    } catch (e) {
      say(e instanceof Error ? e.message : "Couldn't save");
    }
    refresh();
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a name at the door…"
          className="h-12 w-full rounded-xl border border-line bg-ink-2 px-4 placeholder:text-dim focus:border-flare focus:outline-none sm:max-w-md"
        />
        <div className="flex rounded-full border border-line bg-ink-2 p-1 text-sm">
          {(["all", "missing", "in"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3.5 py-1.5 ${filter === f ? "bg-cream text-ink" : "text-mute hover:text-cream"}`}
            >
              {f === "all" ? "All" : f === "missing" ? "Still missing" : "Arrived"}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
        {shown.map((t) => (
          <li key={t.id} className="panel p-3">
            <div className="flex items-baseline gap-2 px-1 pb-2">
              <span className="font-display text-lg font-black text-dim tabular">{String(t.number).padStart(2, "0")}</span>
              <span className="truncate font-display text-lg font-bold tracking-wide uppercase">{t.name}</span>
              <span className="ml-auto font-mono text-xs text-dim">{t.attendance} pts</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {t.members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => toggle(m.id, !m.present)}
                  aria-pressed={m.present}
                  className={`flex min-h-14 items-center gap-2.5 rounded-xl border px-3 text-left text-sm transition-all active:scale-[0.98] ${
                    m.present ? "border-mint/50 bg-mint/10 text-cream" : "border-line bg-ink/60 text-mute hover:border-line-strong"
                  }`}
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full border transition-colors ${
                      m.present ? "border-mint bg-mint text-ink" : "border-line-strong"
                    }`}
                  >
                    {m.present && (
                      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                        <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  <span className="leading-tight">{m.name}</span>
                </button>
              ))}
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="py-8 text-sm text-dim">Nobody matches.</li>}
      </ul>
    </div>
  );
}

function Voting({ data, refresh, say }: Sub) {
  const [busy, setBusy] = useState<Category | null>(null);
  const open = (c: Category) => (c === "pitch" ? data.settings.pitchOpen : data.settings.giftingOpen);
  const colors: Record<Category, string> = { pitch: "var(--color-flare)", gifting: "var(--color-lilac)" };

  async function toggle(c: Category) {
    setBusy(c);
    try {
      await post("/api/admin/voting", { category: c, open: !open(c) });
      await refresh();
      say(`${CATEGORY_META[c].label} voting ${open(c) ? "closed" : "opened"}`);
    } catch (e) {
      say(e instanceof Error ? e.message : "Couldn't update");
    } finally {
      setBusy(null);
    }
  }

  const byNumber = [...data.teams].sort((a, b) => a.number - b.number);
  const maxBallots = data.teams.length - 1;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {CATEGORIES.map((c) => {
        const on = open(c);
        return (
          <section key={c} className="panel overflow-hidden">
            <div className="flex items-start gap-4 p-5">
              <div className="flex-1">
                <p className="eyebrow">Round</p>
                <h2 className="font-display text-3xl font-extrabold tracking-wide uppercase">{CATEGORY_META[c].label}</h2>
                <p className="mt-1 text-sm text-mute">
                  {on ? "Pairs can rate right now." : "Closed. Pairs can see the round but can't rate."}{" "}
                  {data.ballotsCast[c]} ratings in.
                </p>
              </div>
              <button
                onClick={() => toggle(c)}
                disabled={busy === c}
                role="switch"
                aria-checked={on}
                aria-label={`${CATEGORY_META[c].label} voting`}
                className="relative h-9 w-16 shrink-0 rounded-full border transition-colors disabled:opacity-60"
                style={on ? { background: colors[c], borderColor: colors[c] } : { background: "var(--color-ink-4)", borderColor: "var(--color-line-strong)" }}
              >
                <span
                  className="absolute top-1 size-[26px] rounded-full bg-cream shadow transition-all"
                  style={{ left: on ? "calc(100% - 30px)" : "4px" }}
                />
              </button>
            </div>
            <ul className="max-h-[26rem] divide-y divide-line overflow-auto border-t border-line">
              {byNumber.map((t) => {
                const n = c === "pitch" ? t.pitchVotes : t.giftingVotes;
                const avg = c === "pitch" ? t.pitchAvg : t.giftingAvg;
                return (
                  <li key={t.id} className="grid grid-cols-[2rem_1fr_5rem_3.5rem] items-center gap-3 px-5 py-2 text-sm">
                    <span className="font-mono text-xs text-dim">{String(t.number).padStart(2, "0")}</span>
                    <span className="truncate">{t.name}</span>
                    <span className="flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-ink-4">
                        <span className="block h-full rounded-full" style={{ width: `${(n / maxBallots) * 100}%`, background: colors[c] }} />
                      </span>
                      <span className="w-5 text-right font-mono text-[0.6875rem] text-dim tabular">{n}</span>
                    </span>
                    <span className="text-right font-mono text-xs tabular">{avg !== null ? `★${avg.toFixed(1)}` : "—"}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Bonus({ data, refresh, say }: Sub) {
  const byNumber = [...data.teams].sort((a, b) => a.number - b.number);
  const [teamId, setTeamId] = useState("");
  const [points, setPoints] = useState(10);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const name = (id: string) => data.teams.find((t) => t.id === id)?.name ?? id;

  async function give(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await post("/api/admin/bonus", { teamId, points, reason });
      say(`${points > 0 ? "+" : ""}${points} to ${name(teamId)}`);
      setReason("");
      await refresh();
    } catch (err) {
      say(err instanceof Error ? err.message : "Couldn't add");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    try {
      await post(`/api/admin/bonus?id=${encodeURIComponent(id)}`, undefined, "DELETE");
      await refresh();
      say("Removed");
    } catch (err) {
      say(err instanceof Error ? err.message : "Couldn't remove");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <form onSubmit={give} className="panel h-fit p-5">
        <p className="eyebrow">Award or deduct</p>
        <h2 className="font-display text-3xl font-extrabold tracking-wide uppercase">Host’s call</h2>
        <label className="mt-5 block text-sm">
          Pair
          <select
            required
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-line-strong bg-ink/70 px-3 focus:border-flare focus:outline-none"
          >
            <option value="" disabled>
              Choose a pair…
            </option>
            {byNumber.map((t) => (
              <option key={t.id} value={t.id}>
                {String(t.number).padStart(2, "0")} · {t.name}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-4 text-sm">
          Points
          <div className="mt-2 flex flex-wrap gap-2">
            {[-10, 5, 10, 25, 50].map((p) => (
              <button
                type="button"
                key={p}
                onClick={() => setPoints(p)}
                className={`h-10 rounded-lg border px-3 font-mono text-sm ${points === p ? "border-cream bg-cream text-ink" : "border-line text-mute hover:text-cream"}`}
              >
                {p > 0 ? `+${p}` : p}
              </button>
            ))}
            <input
              type="number"
              value={points}
              onChange={(e) => setPoints(parseInt(e.target.value || "0", 10))}
              className="h-10 w-24 rounded-lg border border-line-strong bg-ink/70 px-3 font-mono focus:border-flare focus:outline-none"
              aria-label="Custom points"
            />
          </div>
        </div>
        <label className="mt-4 block text-sm">
          Reason <span className="text-dim">(shown in the log)</span>
          <input
            value={reason}
            maxLength={80}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Best dressed pair"
            className="mt-2 h-12 w-full rounded-xl border border-line-strong bg-ink/70 px-4 placeholder:text-dim focus:border-flare focus:outline-none"
          />
        </label>
        <button
          disabled={busy || !teamId || !points}
          className="mt-5 h-12 w-full rounded-xl bg-flare font-display text-lg font-extrabold tracking-wider text-ink uppercase disabled:opacity-50"
        >
          {points < 0 ? `Deduct ${-points}` : `Award ${points || ""}`}
        </button>
      </form>

      <section className="panel overflow-hidden">
        <p className="eyebrow px-5 pt-5">Log</p>
        {data.bonuses.length === 0 ? (
          <p className="px-5 pt-2 pb-6 text-sm text-dim">No bonus points yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {data.bonuses.map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className={`w-14 font-display text-2xl font-bold tabular ${b.points > 0 ? "text-mint" : "text-flare-soft"}`}>
                  {b.points > 0 ? "+" : ""}
                  {b.points}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{name(b.teamId)}</span>
                  <span className="block truncate text-xs text-dim">
                    {b.reason} · {new Date(b.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </span>
                <button onClick={() => remove(b.id)} className="rounded-lg px-2 py-1 text-xs text-dim hover:bg-ink-4 hover:text-cream">
                  Undo
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

