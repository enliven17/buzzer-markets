"use client";

import { type KeyboardEvent, type ReactNode, useRef } from "react";

import { cn } from "@/lib/utils";

// DESIGN §5.4 radio pill: the checked item sits on a bg-shading pill, no border, no colour.
// `tint` lets the Yes/No picker use green/red shading instead.

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  tint?: "up" | "down";
  disabled?: boolean;
}

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly SegmentOption<T>[];
  onChange: (value: T) => void;
  orientation?: "horizontal" | "vertical";
  size?: "default" | "small";
  className?: string;
  itemClassName?: string;
}

const TINT = { up: "bg-up-tint", down: "bg-down-tint" } as const;
const TEXT = { up: "text-up-text", down: "text-down-text" } as const;

export function Segmented<T extends string>({ label, value, options, onChange, orientation = "horizontal", size = "default", className, itemClassName }: SegmentedProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = options.filter((o) => !o.disabled);

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = enabled.findIndex((o) => o.value === value);
    const next = enabled[(at + step + enabled.length) % enabled.length];
    if (!next) return;
    onChange(next.value);
    refs.current[options.indexOf(next)]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKey} className={cn("flex", orientation === "vertical" ? "flex-col items-start" : "items-center", className)}>
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={o.disabled}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative rounded-full transition-all duration-300 hover:opacity-80 disabled:opacity-40",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-primary-background",
              size === "small" ? "subhead-semibold px-16 py-8" : "body-semibold px-24 py-12",
              checked && o.tint ? TEXT[o.tint] : "text-primary-label",
              itemClassName,
            )}
          >
            {checked && <span aria-hidden className={cn("absolute inset-0 rounded-20", o.tint ? TINT[o.tint] : "bg-shading")} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
