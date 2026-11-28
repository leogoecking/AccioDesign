/**
 * Adapted from Spell UI `spinner` (https://github.com/xxtomm/spell-ui)
 * Licensed under the MIT License (see app/export/licenses/LICENSE-SPELLUI-MIT.txt).
 *
 * Modifications for AccioDesign:
 * - Uses semantic theme color tokens (`text-primary`, `text-muted-foreground`, `text-foreground`,
 *   `text-destructive`) compatible with all 43 themes and Light/Dark modes.
 * - Pure CSS spin animation with explicit `motion-reduce:animate-none`.
 * - Exposes accessible `role="status"` + screen-reader label when not decorative.
 */
import { cn } from "cn";

export type SpinnerSize = "sm" | "md" | "lg";
export type SpinnerTone = "primary" | "muted" | "foreground" | "destructive";

export interface SpinnerProps {
  size?: SpinnerSize;
  tone?: SpinnerTone;
  label?: string;
  decorative?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<SpinnerSize, string> = {
  sm: "size-4",
  md: "size-5",
  lg: "size-7",
};

const TONE_CLASSES: Record<SpinnerTone, string> = {
  primary: "text-primary",
  muted: "text-muted-foreground",
  foreground: "text-foreground",
  destructive: "text-destructive",
};

export function Spinner({
  size = "md",
  tone = "primary",
  label = "Carregando",
  decorative = false,
  className,
}: SpinnerProps) {
  return (
    <span
      data-slot="spinner"
      role={decorative ? undefined : "status"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        TONE_CLASSES[tone],
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={cn(
          "animate-spin motion-reduce:animate-none",
          SIZE_CLASSES[size]
        )}
      >
        <circle
          cx="12"
          cy="12"
          r="9.5"
          stroke="currentColor"
          strokeWidth="2.5"
          className="opacity-20"
        />
        <path
          d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {!decorative ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
