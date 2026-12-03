"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "tm-draft-change";

/** Drafts that could not be written to (or read from) localStorage live here, so typing keeps working for this page view. */
const memory = new Map<string, string>();
let storageFailed = false;

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(key: string, fallback: string): string {
  const held = memory.get(key);

  if (held !== undefined) return held;

  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    storageFailed = true;

    return fallback;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    storageFailed = true;
    memory.set(key, value);
  }
}

function remove(key: string): void {
  memory.delete(key);

  try {
    localStorage.removeItem(key);
  } catch {
    storageFailed = true;
  }
}

/**
 * A text draft kept in this browser only, so a reload mid-answer loses nothing.
 * Reads go through useSyncExternalStore: the server and first client render use `fallback`,
 * then the stored value takes over without a hydration mismatch.
 * When the browser refuses storage the draft stays in memory and the fourth value is a Vietnamese notice to show.
 */
export function useLocalDraft(
  key: string | null,
  fallback: string,
): readonly [string, (value: string) => void, () => void, string | null] {
  const value = useSyncExternalStore(
    subscribe,
    () => (key ? read(key, fallback) : fallback),
    () => fallback,
  );
  const failed = useSyncExternalStore(
    subscribe,
    () => storageFailed,
    () => false,
  );

  const set = useCallback(
    (next: string) => {
      if (!key) return;

      write(key, next);
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );

  const clear = useCallback(() => {
    if (!key) return;

    remove(key);
    window.dispatchEvent(new Event(EVENT));
  }, [key]);

  return [value, set, clear, failed ? "Không lưu được bản nháp trong trình duyệt" : null] as const;
}
