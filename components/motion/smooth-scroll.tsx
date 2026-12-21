"use client";

import "lenis/dist/lenis.css";

import { ReactLenis, useLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { ScrollTrigger } from "./gsap";
import { finePointer, reducedMotion } from "./reveal";

// Low lerp eases each wheel tick out slowly. Dialogs, the wallet modal and opted-out nodes scroll natively.
const OPTIONS = {
  lerp: 0.08,
  wheelMultiplier: 0.9,
  anchors: true,
  prevent: (node: HTMLElement) => !!node.closest?.("dialog, .wallet-adapter-modal, [data-lenis-prevent]"),
} as const;

/** Keeps ScrollTrigger in step with Lenis and starts every route at the top. */
function Sync() {
  const pathname = usePathname();
  const lenis = useLenis(() => ScrollTrigger.update());
  useEffect(() => {
    if (window.location.hash) return;
    lenis?.scrollTo(0, { immediate: true, force: true });
  }, [pathname, lenis]);
  return null;
}

/** Window-level smooth scroll for mouse and trackpad. Touch and reduced motion keep native scrolling. */
export function SmoothScroll() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    // Read after mount: the media queries do not exist on the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnabled(finePointer() && !reducedMotion());
  }, []);
  return enabled ? (
    <ReactLenis root options={OPTIONS}>
      <Sync />
    </ReactLenis>
  ) : null;
}
