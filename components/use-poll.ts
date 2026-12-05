"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Keeps `initial` fresh by polling `url`. Pauses while the tab is hidden. */
export function usePoll<T>(url: string, initial: T, intervalMs = 5000) {
  const [data, setData] = useState<T>(initial);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      const res = await fetch(url, { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error || "Couldn't refresh");
      setData(body);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't refresh");
    } finally {
      inflight.current = false;
    }
  }, [url]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      clearInterval(timer);
      timer = setInterval(() => document.visibilityState === "visible" && refresh(), intervalMs);
    };
    const onVis = () => document.visibilityState === "visible" && refresh();
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh, intervalMs]);

  return { data, setData, error, refresh };
}

export async function post(url: string, payload: unknown, method = "POST") {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || "Something went wrong");
  return body;
}
