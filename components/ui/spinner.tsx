import { cn } from "@/lib/utils";

/** Small grey activity ring (welcome page). */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span role={label ? "status" : undefined} className={cn("inline-flex items-center", className)}>
      <span aria-hidden className="h-16 w-16 animate-spin rounded-full border-2 border-current border-r-transparent opacity-60 [animation-duration:.8s]" />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
