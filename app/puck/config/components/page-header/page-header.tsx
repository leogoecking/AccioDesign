import { Separator } from "~/components/ui/separator";
import { cn } from "cn";
import {
  CompoundBadge,
  type CompoundBadgeProps,
} from "~/puck/components/badge";
import {
  CompoundButton,
  type CompoundButtonProps,
} from "~/puck/components/button";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { resolveVisualVariant, type ComponentVisualVariant } from "~/puck/components/visual-variants";

export interface PageHeaderProps {
  visualVariant?: ComponentVisualVariant<"PageHeader">;
  title: string;
  subtitle?: string;
  badge?: CompoundBadgeProps;
  actions?: CompoundButtonProps[];
  showSeparator?: boolean;
  padding?: CompoundContainerProps["padding"];
}

const styles = {
  original: {
    body: "flex flex-col justify-between gap-4 @min-[640px]/section:flex-row @min-[640px]/section:items-center",
    text: "gap-1.5",
    title: "text-2xl font-semibold @min-[768px]/section:text-3xl",
    titleRow: "items-center gap-2.5",
    subtitle: "max-w-2xl text-sm @min-[768px]/section:text-base",
    actions: "gap-2",
  },
  editorial: {
    body: "flex flex-col items-start gap-5 py-3 @min-[768px]/section:py-5",
    text: "gap-3",
    title: "text-3xl font-semibold leading-tight @min-[768px]/section:text-5xl",
    titleRow: "items-baseline gap-x-4 gap-y-2",
    subtitle: "max-w-prose text-base leading-relaxed",
    actions: "gap-2",
  },
  compact: {
    body: "flex flex-wrap items-end justify-between gap-x-5 gap-y-2",
    text: "gap-1",
    title: "text-lg font-semibold @min-[768px]/section:text-xl",
    titleRow: "items-center gap-2",
    subtitle: "max-w-prose text-sm",
    actions: "gap-1.5",
  },
  executive: {
    body: "grid items-end gap-3 @min-[768px]/section:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
    text: "gap-2",
    title: "text-2xl font-semibold leading-tight @min-[768px]/section:text-4xl",
    titleRow: "items-center gap-3",
    subtitle: "max-w-prose text-sm leading-relaxed",
    actions: "gap-2 border-t pt-3 @min-[768px]/section:justify-end @min-[768px]/section:border-t-0 @min-[768px]/section:pt-0",
  },
};

export const PageHeader = ({
  visualVariant,
  title,
  subtitle,
  badge,
  actions = [],
  showSeparator = true,
  padding,
}: PageHeaderProps) => {
  const variant = resolveVisualVariant("PageHeader", visualVariant);
  const style = styles[variant];

  return (
    <CompoundContainer padding={padding}>
      <div data-visual-variant={variant} className={cn("flex flex-col", variant === "compact" ? "gap-2" : "gap-4")}>
        <div className={style.body}>
          <div className={cn("flex min-w-0 flex-col", style.text)}>
            <div className={cn("flex flex-wrap", style.titleRow)}>
              <h1 className={cn("font-heading tracking-tight", style.title)}>
                {title}
              </h1>
              {badge?.label ? (
                <CompoundBadge
                  label={badge.label}
                  url={badge.url}
                  variant={badge.variant}
                />
              ) : null}
            </div>
            {subtitle ? (
              <p className={cn(variant === "original" ? "text-muted-foreground" : "text-foreground/85", style.subtitle)}>
                {subtitle}
              </p>
            ) : null}
          </div>
          {Array.isArray(actions) && actions.length > 0 ? (
            <div className={cn("flex flex-wrap items-center", style.actions)}>
              {actions
                .filter((action) => Boolean(action.label))
                .map((action, index) => (
                  <CompoundButton
                    key={index}
                    label={action.label}
                    url={action.url}
                    variant={action.variant}
                    size={action.size}
                    icon={action.icon}
                  />
                ))}
            </div>
          ) : null}
        </div>
        {showSeparator ? <Separator /> : null}
      </div>
    </CompoundContainer>
  );
};
