"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribeToMediaQuery(query: string, callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const mql = window.matchMedia(query);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

/**
 * Subscribes to a CSS media query via useSyncExternalStore. Safe inside
 * ClientDndBoundary-guarded trees: TripBoard only mounts after hydration, so
 * the client snapshot (real matchMedia state) drives the first render — the
 * `false` server snapshot is never painted, and no layout flash or hydration
 * mismatch can occur.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (callback: () => void) => subscribeToMediaQuery(query, callback),
    [query],
  );
  const getSnapshot = useCallback(
    () => (typeof window === "undefined" ? false : window.matchMedia(query).matches),
    [query],
  );
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}