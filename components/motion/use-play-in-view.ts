"use client";

import { useInView } from "motion/react";
import { type RefObject } from "react";

/** `data-play` while on screen, so looping CSS illustrations and canvases idle when off screen. */
export function usePlayInView(ref: RefObject<Element | null>) {
  const inView = useInView(ref, { margin: "10% 0px 10% 0px" });
  return inView ? { "data-play": "" } : {};
}
