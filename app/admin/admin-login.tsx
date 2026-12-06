"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "@/components/brand";

export function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    let res: Response;
    try {
      res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
    } catch {
      setError("Can't reach the app server. Is it still running?");
      setBusy(false);
      return;
    }
    if (res.ok) {
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error || `Couldn't sign in (server error ${res.status})`);
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} className="panel w-full max-w-sm p-5 animate-rise sm:p-7">
        <Wordmark />
        <p className="eyebrow mt-8">Host console</p>
        <h1 className="mt-1 font-display text-2xl uppercase sm:text-3xl">Backstage</h1>
        <label className="mt-6 block text-sm">
          Username
          <input
            autoFocus
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-line-strong bg-field px-4 focus:border-accent focus:outline-none"
          />
        </label>
        <label className="mt-4 block text-sm">
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-line-strong bg-field px-4 focus:border-accent focus:outline-none"
          />
        </label>
        <p aria-live="polite" className="min-h-6 pt-3 text-sm text-danger">
          {error}
        </p>
        <button
          disabled={busy}
          className="mt-1 h-12 w-full rounded-xl bg-accent font-display text-sm text-on-accent uppercase disabled:opacity-60"
        >
          {busy ? "Checking…" : "Enter"}
        </button>
      </form>
    </main>
  );
}
