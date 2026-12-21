import { type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

/** DESIGN §9 amount field: h-54 rounded-16 shading fill, body tabular, $ prefix. */
export function AmountField({
  label,
  value,
  onChange,
  invalid = false,
  hint,
  trailing,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  hint?: ReactNode;
  trailing?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-baseline justify-between gap-12">
        <label htmlFor={id} className="subhead-semibold">
          {label}
        </label>
        {hint && <span className="footnote tabular text-secondary-label-aa">{hint}</span>}
      </div>
      <div
        className={cn(
          "flex h-54 items-center gap-4 rounded-16 px-16 transition-colors focus-within:ring-1 focus-within:ring-primary-label focus-within:ring-offset-2 focus-within:ring-offset-primary-background",
          invalid ? "bg-shading-red" : "bg-shading",
        )}
      >
        <span aria-hidden className="body text-secondary-label-aa">
          $
        </span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder="0"
          value={value}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
          className="body tabular h-full w-full min-w-0 bg-transparent outline-none placeholder:text-tertiary-label"
        />
        {trailing}
      </div>
    </div>
  );
}
