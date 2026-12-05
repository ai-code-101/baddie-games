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
  const [me, setMe] = useState<P | null>(null);
  const [buddy, setBuddy] = useState<P | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const buddyRef = useRef<HTMLInputElement>(null);

  // You can't be your own buddy.
  const buddyOptions = useMemo(() => people.filter((p) => p.id !== me?.id), [people, me]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!me) {
      setError("Start typing your name and pick it from the list.");
      return;
    }
    if (!buddy) {
      setError("Now pick your buddy from the list.");
      buddyRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: me.id, buddyId: buddy.id }),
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
    <form onSubmit={submit} className="panel relative p-6 sm:p-8" noValidate>
      {/* Only the glow is clipped, so the name lists can extend past the card. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px]" aria-hidden>
        <div className="absolute -top-24 -right-24 size-64 rounded-full bg-tint/70 blur-3xl" />
      </div>
      <p className="eyebrow">Player sign-in</p>
      <h2 className="mt-2 font-display text-4xl font-extrabold tracking-wide uppercase">Enter the games</h2>
      <p className="mt-2 text-sm text-mute">No accounts, no emails. Pick yourself, then pick your buddy.</p>

      <div className="mt-8 space-y-5">
        <NamePicker
          id="who"
          step="01"
          label="Your name"
          placeholder="Start typing… e.g. Grace"
          options={people}
          value={me}
          onChange={(p) => {
            setMe(p);
            setError(null);
            if (p && buddy?.id === p.id) setBuddy(null);
            if (p) {
              requestAnimationFrame(() => {
                buddyRef.current?.focus({ preventScroll: true });
                // On phones the buddy list opens below the fold: bring it up.
                buddyRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
              });
            }
          }}
        />
        <NamePicker
          id="buddy"
          step="02"
          label="Your buddy’s name"
          placeholder="Start typing… e.g. Anne"
          hint="The person you were paired with on the buddy list."
          options={buddyOptions}
          value={buddy}
          inputRef={buddyRef}
          onChange={(p) => {
            setBuddy(p);
            setError(null);
          }}
        />
      </div>

      <div aria-live="polite" className="min-h-6 pt-4 text-sm text-danger">
        {error}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="group relative mt-1 flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-accent font-display text-xl font-extrabold tracking-wider text-on-accent uppercase transition-transform active:scale-[0.99] disabled:opacity-70"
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

/** Searchable dropdown: type to filter, tap or Enter to pick. */
function NamePicker({
  id,
  step,
  label,
  placeholder,
  hint,
  options,
  value,
  onChange,
  inputRef,
}: {
  id: string;
  step: string;
  label: string;
  placeholder: string;
  hint?: string;
  options: P[];
  value: P | null;
  onChange: (p: P | null) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const text = value ? value.name : query;

  const matches = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return options;
    return options.filter((p) => fold(p.name).split(/\s+/).some((w) => w.startsWith(q)) || fold(p.name).includes(q));
  }, [options, query]);

  function choose(p: P) {
    setQuery(p.name);
    setOpen(false);
    onChange(p);
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between text-sm">
        <span>
          <span className="mr-2 font-mono text-xs text-accent">{step}</span>
          {label}
        </span>
        {value && (
          <button
            type="button"
            className="text-xs text-dim hover:text-fg"
            onClick={() => {
              onChange(null);
              setQuery("");
              setActive(0);
              setOpen(true);
              inputRef?.current?.focus();
            }}
          >
            Change
          </button>
        )}
      </label>
      <div className="relative">
        {value && <Initials name={value.name} hot className="absolute top-1/2 left-3 -translate-y-1/2" />}
        <input
          id={id}
          ref={inputRef}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            setQuery(e.target.value);
            if (value) onChange(null);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => !value && setOpen(true)}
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
          className={`h-13 w-full scroll-mt-16 rounded-xl border border-line-strong bg-field pr-10 text-base text-fg placeholder:text-dim focus:border-accent focus:outline-none ${
            value ? "pl-12" : "pl-4"
          }`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Show all names for ${label}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setOpen((o) => !o);
            inputRef?.current?.focus();
          }}
          className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-mute hover:text-fg"
        >
          <svg viewBox="0 0 20 20" className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
            <path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-line-strong bg-raised p-1.5 shadow-2xl shadow-fg/15"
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
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm ${
                i === active ? "bg-tint text-fg" : "text-mute"
              }`}
            >
              <Initials name={p.name} />
              {p.name}
            </li>
          ))}
        </ul>
      )}
      {hint && <p className="mt-2 text-xs text-dim">{hint}</p>}
    </div>
  );
}
