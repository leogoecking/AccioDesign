/**
 * Adapted from Spell UI `rich-button` (https://github.com/xxtomm/spell-ui)
 * Licensed under the MIT License (see app/export/licenses/LICENSE-SPELLUI-MIT.txt).
 *
 * Modifications for AccioDesign:
 * - Replaced hardcoded color palettes with Tailwind CSS v4 / shadcn semantic tokens and
 *   `color-mix(in oklab, ...)` surface/border highlights compatible with all 43 themes and Dark mode.
 * - Removed any external animation wrapper in favor of native CSS transitions with
 *   `motion-reduce:transition-none`.
 * - Preserved `asChild` via Radix `Slot.Root`, `disabled`, and `focus-visible` accessibility.
 */
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "cn";

export type RichButtonTone =
  | "primary"
  | "secondary"
  | "accent"
  | "destructive"
  | "neutral";

const richButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border font-medium whitespace-nowrap transition-[transform,box-shadow,background-color,border-color,opacity] outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/35 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 motion-reduce:transition-none motion-reduce:active:translate-y-0",
  {
    variants: {
      tone: {
        primary:
          "border-[color-mix(in_oklab,var(--primary),var(--foreground)_16%)] bg-[linear-gradient(180deg,color-mix(in_oklab,var(--primary),white_12%)_0%,var(--primary)_100%)] text-primary-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,white_26%,transparent),0_1px_2px_0_color-mix(in_oklab,var(--primary)_28%,transparent)] hover:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--primary),white_16%)_0%,color-mix(in_oklab,var(--primary),var(--foreground)_8%)_100%)]",
        secondary:
          "border-border bg-[linear-gradient(180deg,color-mix(in_oklab,var(--secondary),white_8%)_0%,var(--secondary)_100%)] text-secondary-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,white_20%,transparent),0_1px_2px_0_color-mix(in_oklab,var(--foreground)_8%,transparent)] hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_6%)]",
        accent:
          "border-[color-mix(in_oklab,var(--accent-foreground),transparent_78%)] bg-[linear-gradient(180deg,color-mix(in_oklab,var(--accent),white_10%)_0%,var(--accent)_100%)] text-accent-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,white_22%,transparent),0_1px_2px_0_color-mix(in_oklab,var(--foreground)_8%,transparent)] hover:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_6%)]",
        destructive:
          "border-[color-mix(in_oklab,var(--destructive),var(--foreground)_18%)] bg-[linear-gradient(180deg,color-mix(in_oklab,var(--destructive),white_12%)_0%,var(--destructive)_100%)] text-destructive-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,white_22%,transparent),0_1px_2px_0_color-mix(in_oklab,var(--destructive)_26%,transparent)] hover:bg-[color-mix(in_oklab,var(--destructive),var(--foreground)_10%)] focus-visible:ring-destructive/30",
        neutral:
          "border-border bg-[linear-gradient(180deg,var(--card)_0%,color-mix(in_oklab,var(--muted),var(--card)_45%)_100%)] text-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,white_20%,transparent),0_1px_2px_0_color-mix(in_oklab,var(--foreground)_8%,transparent)] hover:bg-muted/80",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        default: "h-9 px-4 text-sm",
        lg: "h-10 px-5 text-sm",
      },
    },
    defaultVariants: {
      tone: "primary",
      size: "default",
    },
  }
);

export interface RichButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof richButtonVariants> {
  asChild?: boolean;
}

export const RichButton = React.forwardRef<HTMLButtonElement, RichButtonProps>(
  function RichButton(
    { className, tone = "primary", size = "default", asChild = false, ...props },
    ref
  ) {
    const Comp = asChild ? Slot.Root : "button";
    return (
      <Comp
        ref={ref}
        data-slot="rich-button"
        data-tone={tone}
        data-size={size}
        className={cn(richButtonVariants({ tone, size }), className)}
        {...props}
      />
    );
  }
);

export { richButtonVariants };
