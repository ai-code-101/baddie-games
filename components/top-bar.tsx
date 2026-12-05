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
    <header className="sticky top-0 z-40 border-b border-line bg-ink/75 backdrop-blur-xl">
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
                  active ? "bg-cream text-ink" : "text-mute hover:bg-ink-3 hover:text-cream"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        )}
        <div className="ml-auto flex items-center gap-2">
          {who ? (
            <>
              <span className="hidden items-center gap-2 rounded-full border border-line py-1 pr-3 pl-1 text-sm sm:inline-flex">
                <Initials name={who.name} />
                <span className="max-w-40 truncate">{who.label ?? who.name}</span>
              </span>
              <button
                onClick={logout}
                disabled={busy}
                className="rounded-full px-3 py-1.5 text-sm text-mute transition-colors hover:bg-ink-3 hover:text-cream disabled:opacity-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href={path === "/leaderboard" ? "/" : "/leaderboard"}
              className="rounded-full border border-line-strong px-4 py-1.5 text-sm transition-colors hover:border-cream"
            >
              {path === "/leaderboard" ? "Sign in" : "Leaderboard"}
            </Link>
          )}
        </div>
      </div>
      {nav && (
      <nav className="flex border-t border-line sm:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`flex-1 py-2.5 text-center text-sm ${path === l.href ? "text-cream" : "text-dim"}`}
          >
            {l.label}
            {path === l.href && <span className="mx-auto mt-1 block h-0.5 w-6 rounded-full bg-flare" />}
          </Link>
        ))}
      </nav>
      )}
    </header>
  );
}

export function Initials({ name, hot = false, className = "" }: { name: string; hot?: boolean; className?: string }) {
  const parts = name.replace(/^(Dr|DJ)\s+/, "").split(" ");
  const ini = (parts[0][0] + (parts.at(-1)?.[0] ?? "")).toUpperCase();
  return (
    <span
      className={`grid size-7 shrink-0 place-items-center rounded-full font-mono text-[0.625rem] font-semibold tracking-wider ${
        hot ? "bg-flare text-ink" : "bg-ink-4 text-cream"
      } ${className}`}
      aria-hidden
    >
      {ini}
    </span>
  );
}
