"use client";

import { useRef, useState } from "react";

import { gsap, useGSAP } from "@/components/motion/gsap";
import { REVEAL_EVENT, SPLASH_DONE_EVENT } from "@/components/motion/reveal";
import { Disc } from "@/components/ui/disc";
import { Logo } from "@/components/ui/logo";
import type { Team } from "@/lib/games";

interface SplashClientProps {
  home?: Team;
  away?: Team;
  storageKey: string;
}

/**
 * About 2.2s: a record drops in and spins up while the [buzzer] lockup assembles part by part (its b is a record too).
 * Then the page fades in under it and the record flies
 * into the hero's main slot, landing on a whole turn so the hero record continues from 0deg.
 * Any click, key, wheel or touch skips to the handoff.
 */
export function SplashClient({ home, away, storageKey }: SplashClientProps) {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useGSAP(
    () => {
      const html = document.documentElement;
      const el = root.current;
      if (!el || !html.hasAttribute("data-splash")) {
        setGone(true);
        return;
      }
      const q = gsap.utils.selector(el);
      let revealed = false;
      const reveal = () => {
        if (revealed) return;
        revealed = true;
        window.dispatchEvent(new Event(REVEAL_EVENT));
      };
      const finish = () => {
        reveal();
        try {
          sessionStorage.setItem(storageKey, "1");
        } catch {
          // storage blocked: it plays again next visit, harmless
        }
        html.removeAttribute("data-splash");
        window.dispatchEvent(new Event(SPLASH_DONE_EVENT));
        setGone(true);
      };

      const tl = gsap.timeline({ onComplete: finish });
      tl.set(q("[data-drop]"), { yPercent: -160, scale: 0.7, opacity: 0 })
        .set(q("[data-logo]"), { y: 50, opacity: 0 })
        .to(
          q("[data-drop]"),
          {
            yPercent: 0,
            scale: 1,
            opacity: 1,
            duration: 0.7,
            ease: "back.out(1.5)",
          },
          0,
        )
        .to(q(".disc-rotor"), { rotation: 1080, duration: 2.05, ease: "power2.inOut" }, 0)
        .to(q("[data-logo]"), { y: 0, opacity: 1, duration: 0.6, ease: "expo.out", stagger: 0.06 }, 0.22)
        // The b in the lockup is a record too: its label spins up with the big one.
        .to(q("[data-logo=label]"), { rotation: 1080, transformOrigin: "50% 50%", duration: 1.9, ease: "power2.inOut" }, 0.2)
        .call(reveal, [], 1.5)
        .to(q("[data-mark]"), { opacity: 0, y: -10, duration: 0.3, ease: "power2.in" }, 1.5)
        .to(q("[data-bg]"), { opacity: 0, duration: 0.6, ease: "power2.inOut" }, 1.55);

      // Fly into the hero's main record if it is on screen, else just fade with the backdrop.
      const target = document.querySelector("[data-splash-target]")?.getBoundingClientRect();
      const fly = q("[data-fly]")[0] as HTMLElement | undefined;
      const from = fly?.getBoundingClientRect();
      if (target && from && target.bottom > 0 && target.top < window.innerHeight) {
        tl.to(
          fly!,
          {
            x: target.left + target.width / 2 - (from.left + from.width / 2),
            y: target.top + target.height / 2 - (from.top + from.height / 2),
            scaleX: target.width / from.width,
            scaleY: target.height / from.height,
            duration: 0.65,
            ease: "expo.inOut",
          },
          1.5,
        );
      } else {
        tl.to(fly ?? [], { opacity: 0, scale: 0.9, duration: 0.4 }, 1.55);
      }

      const skip = () => tl.progress(1);
      const opts = { once: true, passive: true } as const;
      window.addEventListener("keydown", skip, opts);
      window.addEventListener("wheel", skip, opts);
      window.addEventListener("touchstart", skip, opts);
      window.addEventListener("pointerdown", skip, opts);
      return () => {
        window.removeEventListener("keydown", skip);
        window.removeEventListener("wheel", skip);
        window.removeEventListener("touchstart", skip);
        window.removeEventListener("pointerdown", skip);
      };
    },
    { scope: root },
  );

  if (gone) return null;
  return (
    <div ref={root} className="splash fixed inset-0 z-[90] flex-col items-center justify-center" aria-hidden>
      <div data-bg className="absolute inset-0 bg-primary-background" />
      <div data-fly className="relative w-[min(58vw,300px)] will-change-transform">
        <div data-drop>
          <Disc home={home} away={away} className="w-full" />
        </div>
      </div>
      <div data-mark className="relative mt-32 text-[clamp(44px,10vw,80px)] leading-none">
        <Logo />
      </div>
    </div>
  );
}
