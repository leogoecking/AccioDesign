import type { VisualSlot } from "~/puck/components/visual-slot";
import { cn } from "cn";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  CompoundBadge,
  type CompoundBadgeProps,
} from "~/puck/components/badge";
import {
  CompoundButton,
  type CompoundButtonProps,
} from "~/puck/components/button";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { PuckIcon, type IconName } from "~/puck/components/icon";
import {
  resolveVisualVariant,
  type DashboardCardVisualVariant,
} from "~/puck/components/visual-variants";

export interface DashboardCardViewProps {
  visualVariant?: DashboardCardVisualVariant;
  title: string;
  description?: string;
  icon?: IconName;
  badge?: CompoundBadgeProps;
  size: "default" | "sm";
  bodyText?: string;
  content?: VisualSlot;
  footerButton?: CompoundButtonProps;
}

export const DashboardCard = ({
  visualVariant,
  title,
  description,
  icon = "none",
  badge,
  size = "default",
  bodyText,
  content: Content,
  footerButton,
}: DashboardCardViewProps) => {
  const variant = resolveVisualVariant("DashboardCard", visualVariant);
  const hasIcon = Boolean(icon && icon !== "none");

  const cardClass = cn("h-full justify-between", {
    "rounded-xl border border-border bg-transparent shadow-none ring-0":
      variant === "minimal",
    "border border-border/80 bg-card shadow-sm ring-0": variant === "refined",
    "border-t-2 border-t-primary bg-[linear-gradient(160deg,color-mix(in_oklab,var(--primary)_11%,var(--card))_0%,var(--card)_58%)] shadow-md ring-1 ring-[color-mix(in_oklab,var(--primary)_28%,var(--border))]":
      variant === "featured",
  });

  const headerClass = cn({
    "border-b border-border/70 bg-muted/35 pb-(--card-spacing)":
      variant === "refined",
    "gap-2.5": variant === "minimal" || variant === "featured",
  });

  const iconBoxClass = cn("flex shrink-0 items-center justify-center", {
    "size-9 rounded-xl bg-muted text-foreground": variant === "original",
    "size-7 rounded-lg text-primary": variant === "minimal",
    "size-9 rounded-lg border border-border bg-card text-foreground shadow-2xs":
      variant === "refined",
    "size-10 rounded-xl bg-primary text-primary-foreground shadow-xs":
      variant === "featured",
  });

  const footerClass = cn({
    "border-t border-border/60 bg-muted/20 pt-(--card-spacing)":
      variant === "refined",
    "justify-end": variant === "featured",
  });

  return (
    <ErrorBoundary>
      <Card
        size={size}
        data-visual-variant={variant}
        className={cardClass}
      >
        <CardHeader className={headerClass}>
          <div
            className={cn(
              "flex min-w-0 items-start",
              variant === "minimal" ? "gap-2.5" : "gap-3"
            )}
          >
            {hasIcon ? (
              <div className={iconBoxClass}>
                <PuckIcon name={icon} className="size-4" />
              </div>
            ) : null}
            <div className="flex min-w-0 flex-col gap-1">
              <CardTitle
                className={cn(
                  variant === "featured" && "text-lg font-semibold tracking-tight",
                  variant === "minimal" && "font-semibold tracking-tight"
                )}
              >
                {title}
              </CardTitle>
              {description ? (
                <CardDescription>{description}</CardDescription>
              ) : null}
            </div>
          </div>
          {badge?.label ? (
            <CardAction>
              <CompoundBadge
                label={badge.label}
                url={badge.url}
                variant={badge.variant}
              />
            </CardAction>
          ) : null}
        </CardHeader>
        {bodyText || Content ? (
          <CardContent className="flex flex-col gap-3">
            {bodyText ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {bodyText}
              </p>
            ) : null}
            {Content ? <Content className="flex flex-col gap-3" /> : null}
          </CardContent>
        ) : null}
        {footerButton?.label ? (
          <CardFooter className={footerClass}>
            <CompoundButton
              label={footerButton.label}
              url={footerButton.url}
              variant={footerButton.variant}
              size={footerButton.size}
              icon={footerButton.icon}
            />
          </CardFooter>
        ) : null}
      </Card>
    </ErrorBoundary>
  );
};
