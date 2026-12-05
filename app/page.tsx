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
      color: "bg-sage",
    },
    {
      n: "02",
      title: "Pitch",
      body: `Present your buddy's business. Every other pair rates it 1–${RATING_MAX}.`,
      color: "bg-accent",
    },
    {
      n: "03",
      title: "Gift",
      body: `Exchange gifts. The room rates them 1–${RATING_MAX}, too.`,
      color: "bg-iris",
    },
  ];

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 pt-6 sm:px-8">
        <Wordmark />
        <Link
          href="/leaderboard"
          className="group inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-sm transition-colors hover:border-fg"
        >
          <span className="size-1.5 animate-pulse-dot rounded-full bg-accent" />
          Live leaderboard
        </Link>
      </header>

      {/* Phones: headline, then sign-in, then how scoring works. Desktop: two columns. */}
      <section className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-5 pt-8 pb-10 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-x-16 lg:gap-y-10 lg:py-14">
        <div className="animate-rise lg:col-start-1 lg:self-end">
          <p className="eyebrow">BNI Achievers · Buddy meet-up<span className="hidden sm:inline"> · Oct ’26 – Mar ’27</span></p>
          <h1 className="mt-5 font-display leading-[0.82] font-black tracking-[-0.01em] uppercase">
            <span className="block text-[clamp(4.5rem,13vw,10.5rem)]">Buddy</span>
            <span className="relative block text-[clamp(4.5rem,13vw,10.5rem)]">
              <span className="outline-text">Games</span>
              <span className="absolute top-[0.18em] -right-1 hidden rotate-[8deg] rounded-full bg-fg px-3 py-1 font-mono text-[0.7rem] font-bold tracking-wider text-on-accent shadow-lg sm:inline-block lg:right-6">
                {ROSTER.length} PAIRS · {PEOPLE.length} ACHIEVERS
              </span>
            </span>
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
                <p className="mt-3 font-display text-2xl font-bold tracking-wide uppercase sm:mt-6">{s.title}</p>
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
        className="border-y border-line bg-card/60 py-3 font-display text-lg font-semibold tracking-wider text-mute uppercase"
      />
    </main>
  );
}
