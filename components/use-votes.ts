"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "amit-badge-voted";
const REFRESH_MS = 30_000;

export type Votes = {
  /** null until the first count has loaded */
  count: number | null;
  /** this browser has already voted */
  voted: boolean;
  /** a vote is being sent */
  sending: boolean;
  /** last request failed */
  error: boolean;
  vote: () => void;
};

// "Has this browser voted" lives in localStorage. Storage can throw (private mode, blocked
// cookies): voting still works then, it just isn't remembered after a reload.
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
};
const remembered = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};
const remember = () => {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {}
  listeners.forEach((notify) => notify());
};

export function useVotes(): Votes {
  const [count, setCount] = useState<number | null>(null);
  const [votedNow, setVotedNow] = useState(false); // voted in this session, remembered or not
  const voted = useSyncExternalStore(subscribe, remembered, () => false) || votedNow;
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/vote", { cache: "no-store" })
        .then((res) => (res.ok ? (res.json() as Promise<{ votes: number }>) : Promise.reject()))
        .then((data) => {
          // don't let a slow poll overwrite a vote that was just added
          if (alive && !busy.current) setCount(data.votes);
          if (alive) setError(false);
        })
        .catch(() => alive && setError(true));
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const vote = useCallback(async () => {
    if (busy.current || voted) return;
    busy.current = true;
    setSending(true);
    setError(false);
    // optimistic, rolled back if the request fails
    setVotedNow(true);
    setCount((c) => (c ?? 0) + 1);
    try {
      const res = await fetch("/api/vote", { method: "POST" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { votes: number };
      setCount(data.votes);
      remember();
    } catch {
      setVotedNow(false);
      setCount((c) => Math.max(0, (c ?? 1) - 1));
      setError(true);
    } finally {
      busy.current = false;
      setSending(false);
    }
  }, [voted]);

  return { count, voted, sending, error, vote };
}
