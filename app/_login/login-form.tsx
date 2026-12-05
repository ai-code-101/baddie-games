"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { Initials } from "@/components/top-bar";

type P = { id: string; name: string };

function fold(s: string) {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function LoginForm({ people }: { people: P[] }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<P | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [buddy, setBuddy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const buddyRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return people;
    return people.filter((p) => fold(p.name).split(/\s+/).some((w) => w.startsWith(q)) || fold(p.name).includes(q));
  }, [people, query]);

  function choose(p: P) {
    setPicked(p);
    setQuery(p.name);
    setOpen(false);
    setError(null);
    requestAnimationFrame(() => buddyRef.current?.focus());
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) {
      setError("Start typing your name and pick it from the list.");
      return;
    }
    if (!buddy.trim()) {
      setError("Enter your buddy's name to unlock.");
      buddyRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: picked.id, buddy }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `Couldn't sign you in (server error ${res.status}). Check the terminal running the app.`);
      router.replace("/play");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Can't reach the app server. Is it still running?"
          : err instanceof Error
            ? err.message
            : "Couldn't sign you in",
      );
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel relative overflow-hidden p-6 sm:p-8" noValidate>
      <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-flare/15 blur-3xl" />
      <p className="eyebrow">Player sign-in</p>
      <h2 className="mt-2 font-display text-4xl font-extrabold tracking-wide uppercase">Enter the games</h2>
      <p className="mt-2 text-sm text-mute">No accounts, no emails. You are you, and your buddy is your key.</p>

      <div className="mt-8 space-y-5">
        <div className="relative">
          <label htmlFor="who" className="mb-2 flex items-baseline justify-between text-sm">
            <span>
              <span className="mr-2 font-mono text-xs text-flare">01</span>Your name
            </span>
            {picked && (
              <button
                type="button"
                className="text-xs text-dim hover:text-cream"
                onClick={() => {
                  setPicked(null);
                  setQuery("");
                  setOpen(true);
                }}
              >
                Change
              </button>
            )}
          </label>
          <div className="relative">
            {picked && <Initials name={picked.name} hot className="absolute top-1/2 left-3 -translate-y-1/2" />}
            <input
              id="who"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              placeholder="Start typing… e.g. Grace"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPicked(null);
                setOpen(true);
                setActive(0);
              }}
              onFocus={() => !picked && setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 120)}
              onKeyDown={(e) => {
                if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) setOpen(true);
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(a + 1, matches.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === "Enter" && open && matches[active]) {
                  e.preventDefault();
                  choose(matches[active]);
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
              className={`h-13 w-full rounded-xl border border-line-strong bg-ink/70 pr-4 text-base text-cream placeholder:text-dim focus:border-flare focus:outline-none ${
                picked ? "pl-12" : "pl-4"
              }`}
            />
          </div>
          {open && (
            <ul
              id={listId}
              role="listbox"
              className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-line-strong bg-ink-3 p-1.5 shadow-2xl shadow-black/50"
            >
              {matches.length === 0 && <li className="px-3 py-3 text-sm text-dim">No one by that name on the buddy list.</li>}
              {matches.map((p, i) => (
                <li
                  key={p.id}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(p);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm ${
                    i === active ? "bg-ink-4 text-cream" : "text-mute"
                  }`}
                >
                  <Initials name={p.name} />
                  {p.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <label htmlFor="buddy" className="mb-2 block text-sm">
            <span className="mr-2 font-mono text-xs text-flare">02</span>Your buddy’s name
          </label>
          <input
            id="buddy"
            ref={buddyRef}
            type="password"
            autoComplete="off"
            placeholder="First and last name"
            value={buddy}
            onChange={(e) => {
              setBuddy(e.target.value);
              setError(null);
            }}
            className="h-13 w-full rounded-xl border border-line-strong bg-ink/70 px-4 text-base text-cream placeholder:text-dim focus:border-flare focus:outline-none"
          />
          <p className="mt-2 text-xs text-dim">This is your password. Case and spelling of titles don’t matter.</p>
        </div>
      </div>

      <div aria-live="polite" className="min-h-6 pt-4 text-sm text-flare-soft">
        {error}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="group relative mt-1 flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-flare font-display text-xl font-extrabold tracking-wider text-ink uppercase transition-transform active:scale-[0.99] disabled:opacity-70"
      >
        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
        {busy ? "Unlocking…" : "Let me in"}
        <svg viewBox="0 0 20 20" className="size-5 transition-transform group-hover:translate-x-1" aria-hidden>
          <path d="M4 10h11m-4-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </form>
  );
}
