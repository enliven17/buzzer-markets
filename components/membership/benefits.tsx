"use client";

import { motion } from "motion/react";
import { type ReactNode, useRef } from "react";

import { usePlayInView } from "@/components/motion/use-play-in-view";
import { cn } from "@/lib/utils";

import { AutoSettle, EveryLeague, LiveAi, Leverage, NoPopups, OneTap } from "./benefit-scenes";

const TILES: { title: string; detail: string; scene: ReactNode; cls: string }[] = [
  { title: "One tap", detail: "12 ms", scene: <OneTap />, cls: "col-span-2 row-span-2" },
  { title: "Live AI", detail: "live", scene: <LiveAi />, cls: "col-span-2" },
  { title: "Auto settle", detail: "$1", scene: <AutoSettle />, cls: "" },
  { title: "3x leverage", detail: "max", scene: <Leverage />, cls: "" },
  { title: "Every league", detail: "4 sports", scene: <EveryLeague />, cls: "md:col-span-2" },
  { title: "No popups", detail: "24 h key", scene: <NoPopups />, cls: "md:col-span-2" },
];

/** What the pass includes: a bento of small live scenes, each with a short title and one mono detail. */
export function Benefits() {
  const ref = useRef<HTMLUListElement>(null);
  const play = usePlayInView(ref);
  return (
    <motion.ul
      ref={ref}
      {...play}
      aria-label="Included"
      className="illo grid w-full auto-rows-[180px] grid-cols-2 gap-8 text-left sm:gap-12 md:auto-rows-[196px] md:grid-cols-4"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-10% 0px" }}
      variants={{ shown: { transition: { staggerChildren: 0.07 } } }}
    >
      {TILES.map((t) => (
        <motion.li
          key={t.title}
          variants={{ hidden: { opacity: 0, y: 20 }, shown: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 170, damping: 20 } } }}
          whileHover={{ y: -4 }}
          className={cn(
            "relative flex flex-col justify-between overflow-hidden rounded-24 bg-secondary-background-dark p-16 shadow-[0_1px_0_rgb(255_255_255/.04)_inset] transition-shadow hover:shadow-long sm:p-20",
            t.cls,
          )}
        >
          <div aria-hidden className="flex flex-1 items-center justify-center">
            {t.scene}
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-8">
            <span className="subhead-semibold">{t.title}</span>
            <span className="note-mono text-secondary-label-aa">{t.detail}</span>
          </div>
        </motion.li>
      ))}
    </motion.ul>
  );
}
