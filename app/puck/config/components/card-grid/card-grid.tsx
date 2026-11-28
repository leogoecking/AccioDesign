import { cn } from "cn";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { CompoundButton } from "~/puck/components/button";
import type { CompoundCardProps } from "~/puck/components/card";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import {
  CompoundContent,
  type CompoundContentProps,
} from "~/puck/components/content";
import { PuckIcon } from "~/puck/components/icon";
import {
  resolveVisualVariant,
  type CardGridVisualVariant,
} from "~/puck/components/visual-variants";

export interface CardGridProps extends CompoundContentProps {
  visualVariant?: CardGridVisualVariant;
  padding?: CompoundContainerProps["padding"];
  columns?: "2" | "3" | "4";
  cards: CompoundCardProps[];
}

export const CardGrid = ({
  visualVariant,
  padding,
  className,
  badge,
  heading,
  description,
  features,
  buttons,
  columns = "3",
  cards = [],
}: CardGridProps) => {
  const variant = resolveVisualVariant("CardGrid", visualVariant);
  const gridColsClass = {
    "2": "@min-[640px]/section:grid-cols-2",
    "3": "@min-[640px]/section:grid-cols-2 @min-[1024px]/section:grid-cols-3",
    "4": "@min-[640px]/section:grid-cols-2 @min-[1024px]/section:grid-cols-4",
  }[columns];

  return (
    <CompoundContainer padding={padding} className={className}>
      <div data-visual-variant={variant} className="flex flex-col gap-8">
        <CompoundContent
          badge={badge}
          heading={heading}
          description={description}
          features={features}
          buttons={buttons}
          alignContent="start"
          spacing="tight"
        />
        <div
          className={cn(
            "grid grid-cols-1",
            variant === "minimal" ? "gap-8" : "gap-6",
            gridColsClass
          )}
        >
          {cards.map((card, index) => {
            const hasIcon = Boolean(card.icon && card.icon !== "none");

            const cardClass = cn("h-full justify-between", {
              "rounded-2xl border border-border bg-card shadow-none ring-0":
                variant === "outlined",
              "border-t-2 border-t-primary/70 bg-card shadow-md ring-1 ring-border/70 transition-shadow hover:shadow-lg motion-reduce:transition-none":
                variant === "elevated",
              "gap-4 rounded-none border-0 border-t border-border bg-transparent py-0 pt-5 shadow-none ring-0":
                variant === "minimal",
            });

            const headerClass = cn({
              "rounded-none px-0": variant === "minimal",
            });

            const headerLayoutClass = cn("flex", {
              "flex-col gap-1.5":
                variant === "original" || variant === "elevated",
              "items-start gap-3": variant === "outlined",
              "flex-col gap-2": variant === "minimal",
            });

            const iconBoxClass = cn("flex items-center justify-center", {
              "mb-2 size-9 rounded-xl bg-muted text-foreground":
                variant === "original",
              "size-9 shrink-0 rounded-lg border border-border bg-muted/40 text-foreground":
                variant === "outlined",
              "mb-2 size-11 rounded-2xl bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] text-primary":
                variant === "elevated",
              "size-7 justify-start text-primary": variant === "minimal",
            });

            const iconClass =
              variant === "elevated" || variant === "minimal"
                ? "size-5"
                : "size-4";

            const textGroupClass = cn("flex min-w-0 flex-col", {
              "gap-1.5": variant !== "outlined",
              "gap-1": variant === "outlined",
            });

            const titleClass = cn({
              "text-lg font-semibold tracking-tight": variant === "elevated",
              "font-heading text-base font-medium text-foreground":
                variant === "minimal",
            });

            const footerClass = cn({
              "border-t border-border/70 pt-(--card-spacing)":
                variant === "outlined",
              "justify-end": variant === "elevated",
              "rounded-none px-0 pt-1": variant === "minimal",
            });

            return (
              <Card key={index} className={cardClass}>
                <CardHeader className={headerClass}>
                  <div className={headerLayoutClass}>
                    {hasIcon ? (
                      <div className={iconBoxClass}>
                        <PuckIcon name={card.icon} className={iconClass} />
                      </div>
                    ) : null}
                    <div className={textGroupClass}>
                      {card.heading ? (
                        <CardTitle className={titleClass}>
                          {card.heading}
                        </CardTitle>
                      ) : null}
                      {card.description ? (
                        <CardDescription>{card.description}</CardDescription>
                      ) : null}
                    </div>
                  </div>
                </CardHeader>
                {card.button?.label ? (
                  <CardFooter className={footerClass}>
                    <CompoundButton
                      label={card.button.label}
                      url={card.button.url}
                      variant={card.button.variant}
                      size={card.button.size}
                      icon={card.button.icon}
                    />
                  </CardFooter>
                ) : (
                  <CardContent className="hidden" />
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </CompoundContainer>
  );
};
