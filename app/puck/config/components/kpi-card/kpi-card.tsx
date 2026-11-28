import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "cn";
import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import type { BadgeVariant } from "~/puck/components/badge";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { PuckIcon, type IconName } from "~/puck/components/icon";
import {
  resolveVisualVariant,
  type KpiCardVisualVariant,
} from "~/puck/components/visual-variants";

export interface KpiCardProps {
  visualVariant?: KpiCardVisualVariant;
  title: string;
  value: string;
  delta?: string;
  trend: "up" | "down" | "neutral";
  helperText?: string;
  icon?: IconName;
  badgeLabel?: string;
  badgeVariant?: BadgeVariant;
}

export function getFeaturedBadgeClass(badgeVariant: BadgeVariant = "secondary"): string {
  if (badgeVariant === "destructive") {
    return "border-primary-foreground/25 bg-destructive text-destructive-foreground shadow-xs dark:bg-destructive dark:text-destructive-foreground";
  }
  if (badgeVariant === "default") {
    return "border-transparent bg-primary-foreground text-primary";
  }
  if (badgeVariant === "outline") {
    return "border-primary-foreground/45 bg-transparent text-primary-foreground";
  }
  return "border-transparent bg-primary-foreground/18 text-primary-foreground";
}

export const KpiCard = ({
  visualVariant,
  title,
  value,
  delta,
  trend = "up",
  helperText,
  icon = "activity",
  badgeLabel,
  badgeVariant = "secondary",
}: KpiCardProps) => {
  const variant = resolveVisualVariant("KpiCard", visualVariant);
  const hasIcon = Boolean(icon && icon !== "none");
  const TrendIcon =
    trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;

  const trendClass = cn("inline-flex items-center gap-1 text-xs font-medium", {
    "text-emerald-600 dark:text-emerald-400":
      trend === "up" && variant !== "featured",
    "text-destructive": trend === "down" && variant !== "featured",
    "text-muted-foreground": trend === "neutral" && variant !== "featured",
    "rounded-full bg-primary-foreground/15 px-2 py-0.5 text-primary-foreground":
      variant === "featured",
  });

  if (variant === "minimal") {
    return (
      <ErrorBoundary>
        <Card
          size="sm"
          data-visual-variant={variant}
          className="h-full justify-between rounded-xl border border-border/80 bg-transparent shadow-none ring-0"
        >
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1">
            <div className="flex min-w-0 items-center gap-2">
              {hasIcon ? (
                <PuckIcon
                  name={icon}
                  className="size-4 shrink-0 text-primary"
                />
              ) : null}
              <CardTitle className="truncate text-sm font-medium text-muted-foreground">
                {title}
              </CardTitle>
            </div>
            {badgeLabel ? (
              <Badge variant={badgeVariant} className="shrink-0">
                {badgeLabel}
              </Badge>
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <span className="font-heading text-3xl font-semibold tracking-tight tabular-nums @min-[360px]/section:text-4xl">
              {value}
            </span>
            {delta || helperText ? (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {delta ? (
                  <span className={trendClass}>
                    <TrendIcon className="size-3.5" aria-hidden="true" />
                    {delta}
                  </span>
                ) : null}
                {helperText ? (
                  <CardDescription className="text-xs">
                    {helperText}
                  </CardDescription>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </ErrorBoundary>
    );
  }

  if (variant === "executive") {
    return (
      <ErrorBoundary>
        <Card
          size="sm"
          data-visual-variant={variant}
          className="h-full justify-between border border-border bg-card shadow-xs ring-0"
        >
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-xs font-semibold tracking-wide text-muted-foreground">
                  {title}
                </CardTitle>
                {badgeLabel ? (
                  <Badge variant={badgeVariant}>{badgeLabel}</Badge>
                ) : null}
              </div>
              <span className="font-heading text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {value}
              </span>
            </div>
            {hasIcon ? (
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40 text-foreground">
                <PuckIcon name={icon} className="size-4" />
              </div>
            ) : null}
          </CardHeader>
          {delta || helperText ? (
            <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/25 pt-3">
              {delta ? (
                <span
                  className={cn(
                    trendClass,
                    "rounded-md border border-border/70 bg-card px-2 py-0.5 tabular-nums"
                  )}
                >
                  <TrendIcon className="size-3.5" aria-hidden="true" />
                  {delta}
                </span>
              ) : null}
              {helperText ? (
                <CardDescription className="text-xs">
                  {helperText}
                </CardDescription>
              ) : null}
            </CardFooter>
          ) : null}
        </Card>
      </ErrorBoundary>
    );
  }

  if (variant === "featured") {
    return (
      <ErrorBoundary>
        <Card
          size="sm"
          data-visual-variant={variant}
          className="h-full justify-between bg-primary text-primary-foreground shadow-md ring-0"
        >
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-sm font-medium text-primary-foreground/85">
              {title}
            </CardTitle>
            <div className="flex items-center gap-2">
              {badgeLabel ? (
                <Badge
                  variant={badgeVariant}
                  className={getFeaturedBadgeClass(badgeVariant)}
                >
                  {badgeLabel}
                </Badge>
              ) : null}
              {hasIcon ? (
                <div className="flex size-8 items-center justify-center rounded-xl bg-primary-foreground/15 text-primary-foreground">
                  <PuckIcon name={icon} className="size-4" />
                </div>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-heading text-3xl font-semibold tracking-tight text-primary-foreground tabular-nums">
                {value}
              </span>
              {delta ? (
                <span className={trendClass}>
                  <TrendIcon className="size-3.5" aria-hidden="true" />
                  {delta}
                </span>
              ) : null}
            </div>
            {helperText ? (
              <CardDescription className="text-xs text-primary-foreground/80">
                {helperText}
              </CardDescription>
            ) : null}
          </CardContent>
        </Card>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Card size="sm" data-visual-variant={variant} className="h-full">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          <div className="flex items-center gap-2">
            {badgeLabel ? (
              <Badge variant={badgeVariant}>{badgeLabel}</Badge>
            ) : null}
            {hasIcon ? (
              <div className="flex size-8 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <PuckIcon name={icon} className="size-4" />
              </div>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
              {value}
            </span>
            {delta ? (
              <span className={trendClass}>
                <TrendIcon className="size-3.5" aria-hidden="true" />
                {delta}
              </span>
            ) : null}
          </div>
          {helperText ? (
            <CardDescription className="text-xs">{helperText}</CardDescription>
          ) : null}
        </CardContent>
      </Card>
    </ErrorBoundary>
  );
};
