"use client";

/** Fired by the splash when it starts handing off to the page (and right away when there is no splash). */
export const REVEAL_EVENT = "buzzer:reveal";

/** Runs `cb` once the landing is visible: now, or when the splash hands off. Returns a cleanup. */
export function onReveal(cb: () => void): () => void {
  if (!document.documentElement.hasAttribute("data-splash")) {
    const id = requestAnimationFrame(cb);
    return () => cancelAnimationFrame(id);
  }
  window.addEventListener(REVEAL_EVENT, cb, { once: true });
  return () => window.removeEventListener(REVEAL_EVENT, cb);
}

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = () => window.matchMedia("(pointer: fine)").matches;

/** Fired when the splash has gone and the hero record has taken over from it. */
export const SPLASH_DONE_EVENT = "buzzer:splash-done";

export function onSplashDone(cb: () => void): () => void {
  if (!document.documentElement.hasAttribute("data-splash")) {
    cb();
    return () => undefined;
  }
  window.addEventListener(SPLASH_DONE_EVENT, cb, { once: true });
  return () => window.removeEventListener(SPLASH_DONE_EVENT, cb);
}
