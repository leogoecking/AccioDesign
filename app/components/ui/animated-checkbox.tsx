/**
 * Adapted from Spell UI `animated-checkbox` (https://github.com/xxtomm/spell-ui)
 * Licensed under the MIT License (see app/export/licenses/LICENSE-SPELLUI-MIT.txt).
 *
 * Modifications for AccioDesign:
 * - Built over Radix UI `Checkbox` primitive (`role="checkbox"`, `aria-checked`, Space key,
 *   `disabled`, `required`) with explicit `<label htmlFor={checkboxId}>` association.
 * - Removed `motion/react` in favor of native CSS stroke/opacity transitions honoring
 *   `prefers-reduced-motion` (`motion-reduce:transition-none`).
 * - Replaced hardcoded colors with semantic theme tokens compatible with Light/Dark modes.
 * - Added full controlled (`checked`) and uncontrolled (`defaultChecked`) state support.
 */
import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { cn } from "cn";

export interface AnimatedCheckboxProps {
  id?: string;
  name?: string;
  value?: string;
  label: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  strikethrough?: boolean;
  className?: string;
  "aria-describedby"?: string;
}

export function AnimatedCheckbox({
  id,
  name,
  value,
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled = false,
  required = false,
  strikethrough = false,
  className,
  "aria-describedby": ariaDescribedBy,
}: AnimatedCheckboxProps) {
  const generatedId = React.useId();
  const checkboxId = id ?? `animated-checkbox-${generatedId}`;
  const descriptionId = `${checkboxId}-desc`;

  const describedBy = [ariaDescribedBy, description ? descriptionId : undefined]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      data-slot="animated-checkbox"
      data-disabled={disabled ? "true" : undefined}
      className={cn("flex items-start gap-2.5", className)}
    >
      <CheckboxPrimitive.Root
        id={checkboxId}
        name={name}
        value={value}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={(nextState) => onCheckedChange?.(nextState === true)}
        disabled={disabled}
        required={required}
        aria-describedby={describedBy || undefined}
        className={cn(
          "peer/checkbox group/checkbox mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-input bg-background text-primary-foreground shadow-xs transition-[background-color,border-color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary motion-reduce:transition-none"
        )}
      >
        <CheckboxPrimitive.Indicator
          forceMount
          className="flex items-center justify-center text-current"
        >
          <svg
            viewBox="0 0 14 14"
            fill="none"
            className="size-3"
            aria-hidden="true"
          >
            <path
              d="M3 7.25L5.75 10L11 4.25"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="opacity-0 [stroke-dasharray:16] [stroke-dashoffset:16] transition-[opacity,stroke-dashoffset] duration-150 ease-out group-data-[state=checked]/checkbox:opacity-100 group-data-[state=checked]/checkbox:[stroke-dashoffset:0] motion-reduce:transition-none"
            />
          </svg>
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>

      <div className="min-w-0 flex-1 space-y-0.5 leading-snug">
        <label
          htmlFor={checkboxId}
          className={cn(
            "block cursor-pointer text-sm font-medium text-foreground select-none peer-disabled/checkbox:cursor-not-allowed peer-disabled/checkbox:opacity-60",
            strikethrough &&
              "peer-data-[state=checked]/checkbox:text-muted-foreground peer-data-[state=checked]/checkbox:line-through"
          )}
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-destructive">
              *
            </span>
          ) : null}
        </label>
        {description ? (
          <p
            id={descriptionId}
            className="text-xs text-muted-foreground break-words"
          >
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
