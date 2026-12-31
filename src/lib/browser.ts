"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** The reader's time zone. The server does not know it and writes dates in UTC. */
export const useTimeZone = () =>
  useSyncExternalStore(
    never,
    () => new Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );

const WIDE = "(min-width: 64rem)";

function onWidth(change: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

/** Whether there is room for two columns. */
export const useIsWide = () =>
  useSyncExternalStore(
    onWidth,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
