/**
 * Adapted from Spell UI `bars-spinner` (https://github.com/xxtomm/spell-ui)
 * Licensed under the MIT License (see app/export/licenses/LICENSE-SPELLUI-MIT.txt).
 *
 * Modifications for AccioDesign:
 * - Implemented with pure CSS keyframes/utilities (`animate-pulse` + staggered delays) and
 *   `motion-reduce:animate-none` without adding animation dependencies.
 * - Uses semantic theme tokens compatible with Light/Dark modes and all 43 themes.
 * - Exposes accessible `role="status"` + screen-reader label when not decorative.
 */
import { cn } from "cn";

export type BarsSpinnerSize = "sm" | "md" | "lg";
export type BarsSpinnerTone = "primary" | "muted" | "foreground" | "destructive";

export interface BarsSpinnerProps {
  size?: BarsSpinnerSize;
  tone?: BarsSpinnerTone;
  label?: string;
  decorative?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<BarsSpinnerSize, string> = {
  sm: "size-4",
  md: "size-5",
  lg: "size-7",
};

const TONE_CLASSES: Record<BarsSpinnerTone, string> = {
  primary: "text-primary",
  muted: "text-muted-foreground",
  foreground: "text-foreground",
  destructive: "text-destructive",
};

const BARS = Array.from({ length: 12 }, (_, index) => index);

export function BarsSpinner({
  size = "md",
  tone = "primary",
  label = "Carregando",
  decorative = false,
  className,
}: BarsSpinnerProps) {
  return (
    <span
      data-slot="bars-spinner"
      role={decorative ? undefined : "status"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
      className={cn(
        "relative inline-block shrink-0",
        SIZE_CLASSES[size],
        TONE_CLASSES[tone],
        className
      )}
    >
      {BARS.map((index) => (
        <span
          key={index}
          aria-hidden="true"
          style={{
            transform: `rotate(${index * 30}deg)`,
            animationDelay: `${(-1.2 + index * 0.1).toFixed(1)}s`,
          }}
          className="absolute inset-0 animate-pulse [animation-duration:1.2s] motion-reduce:animate-none"
        >
          <span className="mx-auto block h-[26%] w-[9%] rounded-full bg-current opacity-85" />
        </span>
      ))}
      {!decorative ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
