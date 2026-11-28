import { Minus, MoveDownLeft, MoveUpRight } from "lucide-react";
import { cn } from "cn";
import { Card, CardContent } from "~/components/ui/card";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import {
  CompoundContent,
  type CompoundContentProps,
} from "~/puck/components/content";
import {
  resolveVisualVariant,
  type StatsVisualVariant,
} from "~/puck/components/visual-variants";

export interface StatsProps extends CompoundContentProps {
  visualVariant?: StatsVisualVariant;
  padding?: CompoundContainerProps["padding"];
  layout?: "section" | "inline";
  statistics: {
    value: string;
    label: string;
    percentage?: number;
    direction?: "none" | "increase" | "decrease";
    polarity?: "none" | "positive" | "negative";
  }[];
}

export const Stats = ({
  visualVariant,
  padding,
  layout = "inline",
  badge,
  heading,
  description,
  buttons,
  statistics = [],
}: StatsProps) => {
  const variant = resolveVisualVariant("Stats", visualVariant);
  const safeStats = Array.isArray(statistics) ? statistics : [];

  const renderStatsItems = (inSection: boolean) => {
    if (variant === "segmented") {
      return (
        <div
          className={cn(
            "grid w-full grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-xs",
            inSection
              ? "@min-[640px]/section:grid-cols-2"
              : "@min-[640px]/section:grid-cols-2 @min-[1280px]/section:grid-cols-4"
          )}
        >
          {safeStats.map((stat, index) => (
            <Stat key={index} {...stat} variant={variant} />
          ))}
        </div>
      );
    }

    if (variant === "compact") {
      return (
        <div
          className={cn(
            "grid w-full grid-cols-1 gap-2.5",
            !inSection && "@min-[768px]/section:grid-cols-2"
          )}
        >
          {safeStats.map((stat, index) => (
            <Stat key={index} {...stat} variant={variant} />
          ))}
        </div>
      );
    }

    return (
      <div
        className={cn(
          "grid w-full grid-cols-1 text-start",
          variant === "editorial" ? "gap-6" : "gap-4",
          inSection
            ? "@min-[640px]/section:grid-cols-2"
            : "@min-[640px]/section:grid-cols-2 @min-[1280px]/section:grid-cols-4"
        )}
      >
        {safeStats.map((stat, index) => (
          <Stat key={index} {...stat} variant={variant} />
        ))}
      </div>
    );
  };

  return (
    <CompoundContainer padding={padding}>
      <div data-visual-variant={variant}>
        {layout === "inline" ? renderStatsItems(false) : null}
        {layout === "section" ? (
          <div className="grid grid-cols-1 gap-8 @min-[1024px]/section:grid-cols-2">
            <CompoundContent
              badge={badge}
              heading={heading}
              description={description}
              buttons={buttons}
            />
            <div className="flex items-center justify-center">
              {renderStatsItems(true)}
            </div>
          </div>
        ) : null}
      </div>
    </CompoundContainer>
  );
};

const Stat = ({
  value,
  label,
  direction,
  polarity,
  percentage,
  variant,
}: StatsProps["statistics"][number] & { variant: StatsVisualVariant }) => {
  const polarityColorClass = cn({
    "text-emerald-600 dark:text-emerald-400": polarity === "positive",
    "text-destructive": polarity === "negative",
    "text-muted-foreground": polarity === "none" || !polarity,
  });

  const directionClassName = cn("mb-4 size-4", polarityColorClass);

  const formattedPercentage =
    typeof percentage === "number" && percentage > 0
      ? `${direction === "increase" ? "+" : direction === "decrease" ? "-" : ""}${percentage}%`
      : null;

  const DirectionGlyph =
    direction === "increase"
      ? MoveUpRight
      : direction === "decrease"
        ? MoveDownLeft
        : Minus;

  if (variant === "segmented") {
    return (
      <div className="flex min-w-0 flex-col justify-between gap-3 bg-card p-5 text-start">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="min-w-0 font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </span>
          {formattedPercentage || (direction && direction !== "none") ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap tabular-nums",
                polarityColorClass
              )}
            >
              <DirectionGlyph className="size-3.5" aria-hidden="true" />
              {formattedPercentage ?? null}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  if (variant === "editorial") {
    return (
      <div className="flex min-w-0 flex-col justify-between gap-2 border-t-2 border-foreground/20 pt-4 text-start">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="min-w-0 font-heading text-3xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </span>
          {formattedPercentage || (direction && direction !== "none") ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full bg-muted/60 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums",
                polarityColorClass
              )}
            >
              <DirectionGlyph className="size-3.5" aria-hidden="true" />
              {formattedPercentage ?? null}
            </span>
          ) : null}
        </div>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-4 py-3 text-start">
        <div className="flex min-w-0 items-center gap-2.5">
          {direction && direction !== "none" ? (
            <DirectionGlyph
              className={cn("size-4 shrink-0", polarityColorClass)}
              aria-hidden="true"
            />
          ) : null}
          <p className="truncate text-sm font-medium text-muted-foreground">
            {label}
          </p>
        </div>
        <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
          <span className="font-heading text-lg font-semibold tracking-tight text-foreground">
            {value}
          </span>
          {formattedPercentage ? (
            <span
              className={cn("text-xs font-medium whitespace-nowrap", polarityColorClass)}
            >
              {formattedPercentage}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <Card size="sm">
      <CardContent className="flex flex-col justify-between gap-1">
        {direction === "increase" ? (
          <MoveUpRight className={directionClassName} />
        ) : null}
        {direction === "decrease" ? (
          <MoveDownLeft className={directionClassName} />
        ) : null}
        <div className="flex flex-row flex-wrap items-baseline gap-x-2 gap-y-0.5 text-start">
          <span className="min-w-0 font-heading text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </span>
          {typeof percentage === "number" && percentage > 0 ? (
            <span className="text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">
              {direction === "increase" ? "+" : null}
              {direction === "decrease" ? "-" : null}
              {percentage}%
            </span>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
};
