import { useState } from "react";
import { Zap } from "lucide-react";
import { cn } from "cn";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { RichButton, type RichButtonTone } from "~/components/ui/rich-button";
import type { ButtonVariant } from "~/puck/components/button";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { PuckIcon, type IconName } from "~/puck/components/icon";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";

export interface QuickActionItem {
  id?: string;
  title: string;
  description?: string;
  actionLabel: string;
  url?: string;
  icon?: IconName;
  tone?: RichButtonTone;
  variant?: ButtonVariant;
  badge?: string;
  disabled?: boolean;
}

export interface QuickActionsViewProps {
  title: string;
  description?: string;
  badgeLabel?: string;
  layout: "grid" | "list";
  columns?: "2" | "3";
  buttonStyle: "default" | "rich";
  actions: QuickActionItem[];
  emptyMessage?: string;
  padding?: CompoundContainerProps["padding"];
  onAction?: (action: QuickActionItem, index: number) => void;
}

export const QuickActions = ({
  title,
  description,
  badgeLabel,
  layout = "grid",
  columns = "2",
  buttonStyle = "rich",
  actions = [],
  emptyMessage = "Nenhum atalho operacional configurado.",
  padding,
  onAction,
}: QuickActionsViewProps) => {
  const isEditorMode = useIsEditorMode();
  const safeActions = Array.isArray(actions) ? actions : [];
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const handleActionClick = (
    event: React.MouseEvent<HTMLElement>,
    action: QuickActionItem,
    index: number
  ) => {
    if (isEditorMode || action.disabled) {
      event.preventDefault();
      return;
    }

    if (action.url) {
      onAction?.(action, index);
      return;
    }

    event.preventDefault();
    if (onAction) {
      setDemoNotice(null);
      onAction(action, index);
      return;
    }

    setDemoNotice(
      `Atalho demonstrativo "${action.actionLabel}": conecte onAction ou informe uma URL para integrar ao fluxo real.`
    );
  };

  const renderActionControl = (action: QuickActionItem, index: number) => {
    const isDisabled = Boolean(action.disabled);
    const hasLink = Boolean(
      action.url && action.url.trim().length > 0 && !isDisabled && !isEditorMode
    );
    const content = (
      <>
        <PuckIcon name={action.icon} className="size-3.5" />
        <span>{action.actionLabel}</span>
      </>
    );

    if (buttonStyle === "rich") {
      if (hasLink) {
        return (
          <RichButton
            asChild
            tone={action.tone ?? "primary"}
            size="sm"
            className="shrink-0"
          >
            <a
              href={action.url}
              onClick={(event) => handleActionClick(event, action, index)}
            >
              {content}
            </a>
          </RichButton>
        );
      }

      return (
        <RichButton
          type="button"
          tone={action.tone ?? "primary"}
          size="sm"
          disabled={isDisabled}
          onClick={(event) => handleActionClick(event, action, index)}
          className="shrink-0"
        >
          {content}
        </RichButton>
      );
    }

    if (hasLink) {
      return (
        <Button
          asChild
          variant={action.variant ?? "outline"}
          size="sm"
          className="shrink-0"
        >
          <a
            href={action.url}
            onClick={(event) => handleActionClick(event, action, index)}
          >
            {content}
          </a>
        </Button>
      );
    }

    return (
      <Button
        type="button"
        variant={action.variant ?? "outline"}
        size="sm"
        disabled={isDisabled}
        onClick={(event) => handleActionClick(event, action, index)}
        className="shrink-0"
      >
        {content}
      </Button>
    );
  };

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <Card className="min-w-0">
          <CardHeader>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Zap
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <CardTitle className="truncate">{title}</CardTitle>
              </div>
              {description ? (
                <CardDescription>{description}</CardDescription>
              ) : null}
            </div>
            {badgeLabel ? (
              <CardAction>
                <Badge variant="secondary">{badgeLabel}</Badge>
              </CardAction>
            ) : null}
          </CardHeader>

          <CardContent className="min-w-0 space-y-3">
            {safeActions.length === 0 ? (
              <div
                role="status"
                className="flex min-h-28 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 py-5 text-center"
              >
                <p className="max-w-xs text-xs text-muted-foreground">
                  {emptyMessage}
                </p>
              </div>
            ) : (
              <div
                role="region"
                aria-label={typeof title === "string" && title.trim() ? title : "Ações rápidas"}
                data-layout={layout}
                className={cn(
                  layout === "grid"
                    ? cn(
                        "grid grid-cols-1 gap-3 @min-[640px]/section:grid-cols-2",
                        columns === "3" && "@min-[1024px]/section:grid-cols-3"
                      )
                    : "flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border/80 bg-card"
                )}
              >
                {safeActions.map((action, index) => {
                  const key = action.id || `${index}-${action.title}`;
                  const isDisabled = Boolean(action.disabled);

                  return (
                    <div
                      key={key}
                      data-slot="quick-action-item"
                      data-disabled={isDisabled ? "true" : undefined}
                      className={cn(
                        "flex min-w-0 justify-between gap-3 transition-colors motion-reduce:transition-none",
                        layout === "grid"
                          ? "flex-col items-start rounded-xl border border-border/80 bg-muted/15 p-3.5 hover:bg-muted/30"
                          : "flex-col px-4 py-3 @min-[520px]/section:flex-row @min-[520px]/section:items-center",
                        isDisabled && "opacity-65 hover:bg-transparent"
                      )}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary"
                        >
                          <PuckIcon
                            name={
                              action.icon && action.icon !== "none"
                                ? action.icon
                                : "zap"
                            }
                            className="size-4"
                          />
                        </span>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="min-w-0 text-sm font-medium text-foreground break-words">
                              {action.title}
                            </span>
                            {action.badge ? (
                              <Badge
                                variant="secondary"
                                className="h-5 px-2 text-[11px]"
                              >
                                {action.badge}
                              </Badge>
                            ) : null}
                          </div>
                          {action.description ? (
                            <p className="text-xs text-muted-foreground break-words">
                              {action.description}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div
                        className={cn(
                          "flex shrink-0 items-center",
                          layout === "grid" && "w-full justify-end pt-1"
                        )}
                      >
                        {renderActionControl(action, index)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {demoNotice ? (
              <p
                role="status"
                data-slot="quick-actions-demo-status"
                className="rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
              >
                {demoNotice}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </ErrorBoundary>
    </CompoundContainer>
  );
};
