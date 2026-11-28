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
import {
  CompoundCard,
  type CompoundCardProps,
} from "~/puck/components/card";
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

            if (variant === "outlined") {
              return (
                <Card
                  key={index}
                  className="h-full justify-between rounded-2xl border border-border bg-card shadow-none ring-0"
                >
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      {hasIcon ? (
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-foreground">
                          <PuckIcon name={card.icon} className="size-4" />
                        </div>
                      ) : null}
                      <div className="flex min-w-0 flex-col gap-1">
                        {card.heading ? (
                          <CardTitle>{card.heading}</CardTitle>
                        ) : null}
                        {card.description ? (
                          <CardDescription>{card.description}</CardDescription>
                        ) : null}
                      </div>
                    </div>
                  </CardHeader>
                  {card.button?.label ? (
                    <CardFooter className="border-t border-border/70 pt-(--card-spacing)">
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
            }

            if (variant === "elevated") {
              return (
                <Card
                  key={index}
                  className="h-full justify-between border-t-2 border-t-primary/70 bg-card shadow-md ring-1 ring-border/70 transition-shadow hover:shadow-lg motion-reduce:transition-none"
                >
                  <CardHeader>
                    {hasIcon ? (
                      <div className="mb-2 flex size-11 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] text-primary">
                        <PuckIcon name={card.icon} className="size-5" />
                      </div>
                    ) : null}
                    {card.heading ? (
                      <CardTitle className="text-lg font-semibold tracking-tight">
                        {card.heading}
                      </CardTitle>
                    ) : null}
                    {card.description ? (
                      <CardDescription>{card.description}</CardDescription>
                    ) : null}
                  </CardHeader>
                  {card.button?.label ? (
                    <CardFooter className="justify-end">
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
            }

            if (variant === "minimal") {
              return (
                <article
                  key={index}
                  className="flex h-full flex-col justify-between gap-4 border-t border-border pt-5"
                >
                  <div className="flex flex-col gap-2">
                    {hasIcon ? (
                      <div className="flex size-7 items-center justify-start text-primary">
                        <PuckIcon name={card.icon} className="size-5" />
                      </div>
                    ) : null}
                    {card.heading ? (
                      <h3 className="font-heading text-base font-medium text-foreground">
                        {card.heading}
                      </h3>
                    ) : null}
                    {card.description ? (
                      <p className="text-sm text-muted-foreground">
                        {card.description}
                      </p>
                    ) : null}
                  </div>
                  {card.button?.label ? (
                    <div className="pt-1">
                      <CompoundButton
                        label={card.button.label}
                        url={card.button.url}
                        variant={card.button.variant}
                        size={card.button.size}
                        icon={card.button.icon}
                      />
                    </div>
                  ) : null}
                </article>
              );
            }

            return (
              <CompoundCard
                key={index}
                icon={card.icon}
                heading={card.heading}
                description={card.description}
                button={card.button}
                className="h-full"
              />
            );
          })}
        </div>
      </div>
    </CompoundContainer>
  );
};
