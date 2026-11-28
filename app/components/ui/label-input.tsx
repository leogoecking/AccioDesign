/**
 * Adapted from Spell UI `label-input` (https://github.com/xxtomm/spell-ui)
 * Licensed under the MIT License (see app/export/licenses/LICENSE-SPELLUI-MIT.txt).
 *
 * Modifications for AccioDesign:
 * - Replaced fixed colors with Tailwind CSS v4 / shadcn semantic tokens (`--border`, `--input`,
 *   `--background`, `--foreground`, `--muted-foreground`, `--ring`, `--primary`, `--destructive`).
 * - Guaranteed accessible `<label htmlFor={inputId}>` association, `aria-invalid`, and
 *   `aria-describedby` linking to helper/error messages via `React.useId()`.
 * - Raised floating label cleanly whenever an explicit placeholder is visible to prevent overlap.
 * - Preserved full controlled/uncontrolled input support, `disabled`, `focus-visible`, and
 *   `motion-reduce:transition-none`.
 */
import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "cn";

export type LabelInputTone = "default" | "primary" | "destructive";

export interface LabelInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  helperText?: string;
  error?: string;
  tone?: LabelInputTone;
  showPasswordToggle?: boolean;
  containerClassName?: string;
}

const toneRingClasses: Record<LabelInputTone, string> = {
  default: "focus-visible:border-ring focus-visible:ring-ring/30",
  primary: "focus-visible:border-primary focus-visible:ring-primary/25",
  destructive: "focus-visible:border-destructive focus-visible:ring-destructive/25",
};

export const LabelInput = React.forwardRef<HTMLInputElement, LabelInputProps>(
  function LabelInput(
    {
      id,
      label,
      helperText,
      error,
      tone = "default",
      type = "text",
      placeholder,
      disabled = false,
      required = false,
      showPasswordToggle,
      containerClassName,
      className,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) {
    const generatedId = React.useId();
    const inputId = id ?? `label-input-${generatedId}`;
    const helperId = `${inputId}-helper`;
    const errorId = `${inputId}-error`;

    const isPassword = type === "password";
    const canTogglePassword = isPassword && showPasswordToggle !== false;
    const [showPassword, setShowPassword] = React.useState(false);

    const resolvedType =
      canTogglePassword && showPassword ? "text" : type;

    const hasVisiblePlaceholder =
      typeof placeholder === "string" && placeholder.trim().length > 0;
    const hasError = Boolean(error && error.trim().length > 0);
    const resolvedTone: LabelInputTone = hasError ? "destructive" : tone;

    const describedByParts: string[] = [];
    if (ariaDescribedBy) describedByParts.push(ariaDescribedBy);
    if (helperText) describedByParts.push(helperId);
    if (hasError) describedByParts.push(errorId);

    return (
      <div
        data-slot="label-input"
        data-disabled={disabled ? "true" : undefined}
        className={cn("w-full min-w-0 space-y-1.5", containerClassName)}
      >
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            disabled={disabled}
            required={required}
            placeholder={hasVisiblePlaceholder ? placeholder : " "}
            aria-invalid={hasError || ariaInvalid ? true : undefined}
            aria-describedby={
              describedByParts.length > 0 ? describedByParts.join(" ") : undefined
            }
            className={cn(
              "peer h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3.5 pt-5 pb-1.5 text-sm text-foreground shadow-xs transition-[border-color,box-shadow,background-color] outline-none placeholder:text-muted-foreground/70 focus-visible:ring-3 disabled:cursor-not-allowed disabled:bg-muted/40 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive/20 motion-reduce:transition-none",
              toneRingClasses[resolvedTone],
              canTogglePassword && "pr-10",
              className
            )}
            {...props}
          />
          <label
            htmlFor={inputId}
            className={cn(
              "pointer-events-none absolute left-3.5 max-w-[calc(100%-3rem)] truncate text-muted-foreground transition-all select-none motion-reduce:transition-none",
              hasVisiblePlaceholder
                ? "top-1.5 text-[11px] font-medium"
                : "top-1.5 text-[11px] font-medium peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-medium",
              hasError
                ? "text-destructive"
                : "peer-focus:text-foreground",
              disabled && "opacity-60"
            )}
          >
            {label}
            {required ? (
              <span aria-hidden="true" className="ml-0.5 text-destructive">
                *
              </span>
            ) : null}
          </label>

          {canTogglePassword ? (
            <button
              type="button"
              data-slot="password-toggle"
              disabled={disabled}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>

        {helperText ? (
          <p id={helperId} className="text-xs text-muted-foreground">
            {helperText}
          </p>
        ) : null}

        {hasError ? (
          <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  }
);
