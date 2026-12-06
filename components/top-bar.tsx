"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "./brand";

type Props = {
  who?: { name: string; label?: string } | null;
  logoutUrl?: string;
  nav?: boolean;
};

const LINKS = [
  { href: "/play", label: "Play" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export function TopBar({ who, logoutUrl, nav = true }: Props) {
  const path = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    if (!logoutUrl) return;
    setBusy(true);
    await fetch(logoutUrl, { method: "POST" });
    router.replace(logoutUrl.includes("admin") ? "/admin" : "/");
    router.refresh();
  }

  return (
    <>
    <header className="sticky top-0 z-40 border-b-2 border-accent bg-bni-black/95 text-bni-white backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Wordmark href={who ? "/play" : "/"} />
        {nav && (
        <nav className="ml-2 hidden items-center gap-1 sm:flex">
          {LINKS.map((l) => {
            const active = path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                  active ? "bg-accent text-on-accent" : "text-white/65 hover:bg-white/10 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {who ? (
            <>
              <span className="hidden items-center gap-2 rounded-full border border-white/15 py-1 pr-3 pl-1 text-sm sm:inline-flex">
                <Initials name={who.name} hot />
                <span className="max-w-40 truncate">{who.label ?? who.name}</span>
              </span>
              <button
                onClick={logout}
                disabled={busy}
                className="shrink-0 rounded-full px-3 py-1.5 text-sm text-white/65 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href={path === "/leaderboard" ? "/" : "/leaderboard"}
              className="shrink-0 rounded-full border border-white/25 px-4 py-1.5 text-sm transition-colors hover:border-white"
            >
              {path === "/leaderboard" ? "Sign in" : "Leaderboard"}
            </Link>
          )}
        </div>
      </div>
    </header>
    {nav && (
      // Phones: primary nav sits at the bottom, within thumb reach.
      <nav
        aria-label="Primary"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 bg-bni-black/95 text-bni-white backdrop-blur-xl sm:hidden"
      >
        <div className="flex h-16">
          {LINKS.map((l) => {
            const active = path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium tracking-wide ${
                  active ? "text-white" : "text-white/55"
                }`}
              >
                {active && <span className="absolute top-0 h-0.5 w-10 rounded-full bg-accent" />}
                <NavIcon name={l.href} />
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
    )}
    </>
  );
}

function NavIcon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="size-[22px]" aria-hidden>
      {name === "/play" ? (
        <>
          <circle cx="12" cy="12" r="8.5" {...common} />
          <path d="m12 7.5 1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4Z" {...common} />
        </>
      ) : (
        <>
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" {...common} />
          <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" {...common} />
        </>
      )}
    </svg>
  );
}

export function Initials({ name, hot = false, className = "" }: { name: string; hot?: boolean; className?: string }) {
  const parts = name.replace(/^(Dr|DJ)\s+/, "").split(" ");
  const ini = (parts[0][0] + (parts.at(-1)?.[0] ?? "")).toUpperCase();
  return (
    <span
      className={`grid size-7 shrink-0 place-items-center rounded-full font-mono text-[0.625rem] font-semibold tracking-wider ${
        hot ? "bg-accent text-on-accent" : "bg-tint text-fg"
      } ${className}`}
      aria-hidden
    >
      {ini}
    </span>
  );
}
