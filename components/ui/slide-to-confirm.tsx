"use client";

// Restyled from the portfolio slide-to-confirm: knob 46px, commit at 75%, success #22c55e (DESIGN §5.8).
// Keyboard: Enter or Space on the knob confirms, so the control is never pointer-only.

import { ArrowRight, Check } from "@phosphor-icons/react";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const PAD = 4;
const KNOB = 46;
const COMMIT = 0.75;

export function SlideToConfirm({ label, onConfirm, disabled = false }: { label: string; onConfirm: () => void; disabled?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [x, setX] = useState(0);
  /** Knob travel in px, measured when a drag or key press starts. */
  const [range, setRange] = useState(0);
  const [done, setDone] = useState(false);

  const measure = () => {
    const r = Math.max(0, (track.current?.offsetWidth ?? 0) - KNOB - PAD * 2);
    setRange(r);
    return r;
  };
  const commit = (r = range) => {
    setX(r);
    setDone(true);
    onConfirm();
  };

  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragging || !track.current) return;
    const left = track.current.getBoundingClientRect().left;
    setX(Math.min(Math.max(e.clientX - left - PAD - KNOB / 2, 0), range));
  };
  const onUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (range > 0 && x / range >= COMMIT) commit();
    else setX(0);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!done && !disabled) commit(measure());
  };
  const progress = range > 0 ? x / range : 0;

  return (
    <div ref={track} className={cn("relative h-54 w-full select-none overflow-hidden rounded-12 transition-colors duration-300", done ? "bg-[#22c55e]" : "bg-shading", disabled && "opacity-60")}>
      <span
        aria-hidden
        className={cn("body-semibold absolute inset-0 flex items-center justify-center", done ? "text-white" : "text-secondary-label-aa")}
        style={{ opacity: done ? 1 : 1 - progress * 1.4 }}
      >
        {label}
      </span>
      <button
        type="button"
        aria-label={label}
        disabled={done || disabled}
        onPointerDown={(e) => {
          measure();
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        className={cn(
          "absolute left-4 top-4 flex h-[46px] w-[46px] touch-none items-center justify-center rounded-[9px] bg-button-primary text-button-label-primary shadow-lg",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2",
          dragging ? "" : "transition-transform duration-300 ease-out",
          done ? "cursor-default" : "cursor-grab active:cursor-grabbing",
        )}
        style={{ transform: `translate3d(${x}px,0,0)` }}
      >
        {done ? <Check size={20} aria-hidden /> : <ArrowRight size={20} aria-hidden />}
      </button>
    </div>
  );
}
