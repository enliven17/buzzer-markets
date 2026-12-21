import { type ComponentPropsWithoutRef, forwardRef } from "react";

import { cn } from "@/lib/utils";

import { Spinner } from "./spinner";

// DESIGN §5.1, verbatim variants. Hover .8, press scale .96, disabled .6.
const BASE =
  "inline-flex shrink-0 select-none items-center justify-center gap-8 whitespace-nowrap transition-[opacity,transform] duration-150 hover:opacity-80 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-primary-background";

const VARIANTS = {
  primary: "bg-button-primary text-button-label-primary shadow-lg",
  secondary: "bg-shading text-primary-label",
  destructive: "bg-shading-red text-down-text",
  ghost: "text-secondary-label-aa hover:bg-shading",
  elevated: "bg-elevated text-white shadow-lg",
} as const;

const SIZES = {
  large: "body-semibold h-54 rounded-full px-24",
  default: "subhead-semibold h-44 rounded-full px-16",
  small: "subhead-semibold h-36 rounded-full px-12 sm:h-32",
  tile: "subhead-semibold h-44 min-w-44 rounded-20 px-12",
  icon: "h-44 w-44 rounded-20",
  "icon-small": "h-32 w-32 rounded-10",
  "icon-round": "h-36 w-36 rounded-full sm:h-32 sm:w-32",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

/** Class string for links styled as buttons. */
export function buttonClass({ variant = "primary", size = "default", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Shown next to the spinner while loading. */
  loadingLabel?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, loading = false, loadingLabel, className, children, disabled, type = "button", ...props },
  ref,
) {
  return (
    <button ref={ref} type={type} aria-busy={loading || undefined} disabled={disabled || loading} className={buttonClass({ variant, size, className })} {...props}>
      {loading ? (
        <>
          <Spinner />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
});
