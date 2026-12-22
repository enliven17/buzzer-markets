"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** The URL's query, read after hydration (empty on the server) so the page itself can stay static. */
export function useUrlQuery() {
  return new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search, () => ""));
}
