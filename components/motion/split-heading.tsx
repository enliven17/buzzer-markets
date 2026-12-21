"use client";

import { Fragment, useRef } from "react";

import { cn } from "@/lib/utils";

import { gsap, useGSAP } from "./gsap";
import { onReveal, reducedMotion } from "./reveal";

interface SplitHeadingProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  /** "scroll" plays when the heading enters the viewport, "reveal" when the landing is shown. */
  trigger?: "scroll" | "reveal";
  delay?: number;
  id?: string;
  /** A second sentence in the secondary tone, same size (the brand two-tone headline). */
  tail?: string;
  tailClassName?: string;
  /** Start the tail on its own line. */
  tailBreak?: boolean;
}

/** Words rise out of a mask one after another (padded so descenders and accents are never cut). Screen readers get the plain text via aria-label. */
export function SplitHeading({ text, as = "h2", className, trigger = "scroll", delay = 0, id, tail, tailClassName = "text-secondary-label-aa", tailBreak = false }: SplitHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const words = ref.current?.querySelectorAll<HTMLElement>("[data-word]");
      if (!words?.length || reducedMotion()) return;
      gsap.set(words, { yPercent: 135, rotate: 4 });
      // At rest nothing stays masked: drop the clip once the last word lands.
      const unmask = () => ref.current?.querySelectorAll<HTMLElement>("[data-mask]").forEach((m) => (m.style.overflow = "visible"));
      const play = () =>
        gsap.to(words, {
          yPercent: 0,
          rotate: 0,
          duration: 1,
          ease: "expo.out",
          stagger: 0.06,
          delay,
          onComplete: unmask,
        });
      if (trigger === "reveal") return onReveal(play);
      gsap.to(words, {
        yPercent: 0,
        rotate: 0,
        duration: 1,
        ease: "expo.out",
        stagger: 0.05,
        onComplete: unmask,
        scrollTrigger: { trigger: ref.current, start: "top 88%", once: true },
      });
    },
    { scope: ref },
  );

  const words = [...text.split(" ").map((w) => [w, false] as const), ...(tail ? tail.split(" ").map((w) => [w, true] as const) : [])];
  const label = tail ? `${text} ${tail}` : text;
  // One tag type for the ref; the rendered element is still the one asked for.
  const Tag = as as "h2";
  return (
    <Tag ref={ref} id={id} className={cn("text-balance", className)} aria-label={label}>
      {words.map(([w, muted], i) => (
        <Fragment key={i}>
          <span aria-hidden data-mask className="-my-[0.2em] inline-block overflow-hidden py-[0.2em] align-bottom">
            <span data-word className={cn("inline-block origin-bottom-left will-change-transform", muted && tailClassName)}>
              {w}
            </span>
          </span>
          {i < words.length - 1 && (tailBreak && words[i + 1]![1] && !muted ? <br /> : " ")}
        </Fragment>
      ))}
    </Tag>
  );
}
