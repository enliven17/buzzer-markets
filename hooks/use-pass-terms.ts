"use client";

import { useEffect, useState } from "react";

import { type PassTerms, readPassTerms } from "@/lib/pass";

/** Pass price and period from chain. undefined while loading, null when unavailable. */
export function usePassTerms(): PassTerms | null | undefined {
  const [terms, setTerms] = useState<PassTerms | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void readPassTerms().then((t) => alive && setTerms(t));
    return () => {
      alive = false;
    };
  }, []);
  return terms;
}
