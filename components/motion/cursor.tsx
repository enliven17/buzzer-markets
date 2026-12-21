"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { finePointer, reducedMotion } from "./reveal";

type State = "dot" | "link" | "label";

/**
 * A follower that grows over links and shows a word over `[data-cursor="Word"]` (discs, prices).
 * The system cursor stays visible; this only adds a layer. Fine pointers only.
 */
export function Cursor() {
  const [on, setOn] = useState(false);
  const [state, setState] = useState<State>("dot");
  const [label, setLabel] = useState("");
  const [hidden, setHidden] = useState(true);
  const raw = { x: useMotionValue(-100), y: useMotionValue(-100) };
  const x = useSpring(raw.x, { stiffness: 700, damping: 45, mass: 0.4 });
  const y = useSpring(raw.y, { stiffness: 700, damping: 45, mass: 0.4 });
  const last = useRef<Element | null>(null);

  useEffect(() => {
    if (!finePointer() || reducedMotion()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability only known in the browser
    setOn(true);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      raw.x.set(e.clientX);
      raw.y.set(e.clientY);
      setHidden(false);
      if (e.target === last.current) return;
      last.current = e.target as Element;
      const el = last.current?.closest?.("[data-cursor], a, button, [role=radio], summary, label");
      const word = el?.getAttribute("data-cursor");
      setLabel(word ?? "");
      // data-cursor="" opts out: nothing is drawn over that element (the hero discs).
      setState(word ? "label" : el && word !== "" ? "link" : "dot");
    };
    const leave = () => setHidden(true);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [raw.x, raw.y]);

  if (!on) return null;
  return (
    <motion.div aria-hidden className="cursor" data-state={state} data-hidden={hidden ? "" : undefined} style={{ x, y }}>
      <div className="cursor-ring">
        <span className="cursor-text">{label}</span>
      </div>
    </motion.div>
  );
}
