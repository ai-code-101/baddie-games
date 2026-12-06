import { redirect } from "next/navigation";
import { Wordmark } from "@/components/brand";
import { Marquee } from "@/components/marquee";
import { PEOPLE, ROSTER } from "@/lib/roster";
import { ATTENDANCE_POINTS_PER_BUDDY, RATING_MAX, RATING_MULTIPLIER } from "@/lib/scoring";
import { getPlayer } from "@/lib/session";
import Link from "next/link";
import { LoginForm } from "./_login/login-form";

export default async function Home() {
  if (await getPlayer()) redirect("/play");

  const people = PEOPLE.map((p) => ({ id: p.id, name: p.name })).sort((a, b) => a.name.localeCompare(b.name));
  const pairs = ROSTER.map((t) => `${t.members[0].short} & ${t.members[1].short}`);

  const steps = [
    {
      n: "01",
      title: "Show up",
      body: `${ATTENDANCE_POINTS_PER_BUDDY} points for every buddy the host checks in at the door.`,
      color: "bg-attend",
    },
    {
      n: "02",
      title: "Pitch",
      body: `Present your buddy's business. Every other pair rates it 1–${RATING_MAX}.`,
      color: "bg-pitch",
    },
    {
      n: "03",
      title: "Gift",
      body: `Exchange gifts. The room rates them 1–${RATING_MAX}, too.`,
      color: "bg-gift",
    },
  ];

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <header className="border-b-2 border-accent bg-bni-black text-bni-white">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Wordmark />
          <Link
            href="/leaderboard"
            aria-label="Live leaderboard"
            className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-white/25 px-3 py-2 text-sm transition-colors hover:border-white sm:px-4"
          >
            <span className="size-1.5 animate-pulse-dot rounded-full bg-accent" />
            {/* Phones: just the trophy, so the name has room. */}
            <svg viewBox="0 0 24 24" className="size-[18px] sm:hidden" aria-hidden>
              <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" />
              </g>
            </svg>
            <span className="hidden sm:inline">Live leaderboard</span>
          </Link>
        </div>
      </header>

      {/* Phones: headline, then sign-in, then how scoring works. Desktop: two columns. */}
      <section className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-5 pt-8 pb-10 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-x-16 lg:gap-y-10 lg:py-14">
        <div className="animate-rise lg:col-start-1 lg:self-end">
          <p className="eyebrow">Buddy meet-up · Oct ’26 – Mar ’27</p>
          <h1 className="mt-5 font-display leading-[0.95] uppercase">
            <span className="flex items-center gap-3 text-[clamp(1rem,4vw,1.75rem)] text-mute">
              The
              <span className="h-[3px] w-10 bg-accent sm:w-16" aria-hidden />
              <span className="hidden -rotate-2 rounded-full bg-bni-black px-3 py-1 font-mono text-[0.7rem] font-bold tracking-wider text-bni-white shadow-lg sm:inline-block">
                {ROSTER.length} PAIRS · {PEOPLE.length} PLAYERS
              </span>
            </span>
            <span className="mt-2 block text-[clamp(3rem,15.5vw,6.75rem)]">Buddy</span>
            <span className="block text-[clamp(3rem,15.5vw,6.75rem)] text-accent">Games</span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-base leading-relaxed text-mute sm:mt-7 sm:text-lg">
            Months of learning each other’s businesses come down to one night.{" "}
            <span className="text-fg">Check in, pitch your buddy, swap gifts,</span> and let the room decide who
            climbs the board.
          </p>
        </div>

        <div className="relative z-10 animate-rise [animation-delay:160ms] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <LoginForm people={people} />
        </div>

        <div className="lg:col-start-1 lg:self-start">
          <ol className="grid gap-3 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li
                key={s.n}
                className="panel animate-rise p-4"
                style={{ animationDelay: `${120 + i * 90}ms` }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-dim">{s.n}</span>
                  <span className={`size-2 rounded-full ${s.color}`} />
                </div>
                <p className="mt-3 font-display text-lg uppercase sm:mt-6">{s.title}</p>
                <p className="mt-1 text-sm leading-snug text-mute">{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 font-mono text-[0.6875rem] tracking-wide text-dim">
            Ratings score as the average × {RATING_MULTIPLIER}, so each round is worth up to{" "}
            {RATING_MAX * RATING_MULTIPLIER} points.
          </p>
        </div>
      </section>

      <Marquee
        items={pairs}
        className="bg-bni-black py-3.5 font-display text-sm text-white/80 uppercase"
      />
    </main>
  );
}
