import { cn } from "@/lib/utils";

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <svg viewBox="0 0 64 64" className="size-7" aria-hidden="true">
        <rect
          width="64"
          height="64"
          rx="14"
          className={inverted ? "fill-primary-foreground" : "fill-primary"}
        />
        <path
          d="M32 12v30M32 16l14 22H32z"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          className={
            inverted
              ? "fill-primary stroke-primary"
              : "fill-primary-foreground stroke-primary-foreground"
          }
        />
        <path
          d="M14 47c6 5 12 5 18 0 6 5 12 5 18 0"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-teal"
        />
      </svg>
      Crewledger
    </span>
  );
}
