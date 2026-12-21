"use client";

import { useCallback, useSyncExternalStore } from "react";

import { type Sport, SPORTS } from "@/lib/games";

const KEY = "buzzer:sports";
const listeners = new Set<() => void>();
const EMPTY: Sport[] = [];
let cache: { raw: string | null; value: Sport[] } = { raw: null, value: EMPTY };

function read(): Sport[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cache.raw) return cache.value;
  let value: Sport[] = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) value = SPORTS.map((s) => s.id).filter((id) => parsed.includes(id));
  } catch {
    value = EMPTY;
  }
  cache = { raw, value };
  return value;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** Sports picked during onboarding, persisted in localStorage. Empty on the server. */
export function useSports() {
  const sports = useSyncExternalStore(subscribe, read, () => EMPTY);
  const setSports = useCallback((next: Sport[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: the pick lives for this render only */
    }
    listeners.forEach((l) => l());
  }, []);
  return { sports, setSports };
}

const noop = () => () => undefined;
/** True after hydration. Wallet and storage state only exist in the browser. */
export const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
