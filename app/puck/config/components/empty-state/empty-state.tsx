import { useState } from "react";
import { cn } from "cn";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { RichButton, type RichButtonTone } from "~/components/ui/rich-button";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { PuckIcon, type IconName } from "~/puck/components/icon";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";

export type EmptyStatePreset =
  | "no-records"
  | "no-results"
  | "unavailable"
  | "custom";

export interface EmptyStateViewProps {
  preset?: EmptyStatePreset;
  variant: "centered" | "compact";
  icon?: IconName;
  badgeLabel?: string;
  title: string;
  description?: string;
  primaryActionLabel?: string;
  primaryActionUrl?: string;
  primaryActionTone?: RichButtonTone;
  secondaryActionLabel?: string;
  secondaryActionUrl?: string;
  padding?: CompoundContainerProps["padding"];
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
}

export const EMPTY_STATE_PRESETS: Record<
  Exclude<EmptyStatePreset, "custom">,
  {
    icon: IconName;
    badgeLabel: string;
    title: string;
    description: string;
    primaryActionLabel: string;
    secondaryActionLabel: string;
  }
> = {
  "no-records": {
    icon: "inbox",
    badgeLabel: "Sem registros",
    title: "Nenhum registro cadastrado",
    description:
      "Cadastre o primeiro item ou importe uma base existente para iniciar o acompanhamento.",
    primaryActionLabel: "Novo registro",
    secondaryActionLabel: "Importar base",
  },
  "no-results": {
    icon: "search",
    badgeLabel: "Sem resultados",
    title: "Nenhum resultado encontrado",
    description:
      "Ajuste os filtros aplicados ou tente pesquisar por outro identificador.",
    primaryActionLabel: "Limpar filtros",
    secondaryActionLabel: "Nova busca",
  },
  unavailable: {
    icon: "alert-circle",
    badgeLabel: "Indisponível",
    title: "Dados temporariamente indisponíveis",
    description:
      "Não foi possível carregar os registros neste momento. Tente atualizar novamente em instantes.",
    primaryActionLabel: "Tentar novamente",
    secondaryActionLabel: "Ver status",
  },
};

export const EmptyState = ({
  preset = "no-records",
  variant = "centered",
  icon,
  badgeLabel,
  title,
  description,
  primaryActionLabel,
  primaryActionUrl,
  primaryActionTone = "primary",
  secondaryActionLabel,
  secondaryActionUrl,
  padding,
  onPrimaryAction,
  onSecondaryAction,
}: EmptyStateViewProps) => {
  const isEditorMode = useIsEditorMode();
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const presetMeta =
    preset !== "custom" ? EMPTY_STATE_PRESETS[preset] : undefined;

  const resolvedTitle =
    typeof title === "string"
      ? title.trim() || presetMeta?.title || "Nenhum dado disponível"
      : title || presetMeta?.title || "Nenhum dado disponível";

  const resolvedDescription =
    typeof description === "string"
      ? description.trim() || presetMeta?.description || ""
      : description;

  const resolvedIcon: IconName =
    icon && icon !== "none" ? icon : presetMeta?.icon ?? "inbox";

  const isCompact = variant === "compact";

  const handleActionClick = (
    event: React.MouseEvent<HTMLElement>,
    kind: "primary" | "secondary",
    url?: string,
    label?: string
  ) => {
    if (isEditorMode) {
      event.preventDefault();
      return;
    }

    const callback = kind === "primary" ? onPrimaryAction : onSecondaryAction;
    if (url && url.trim().length > 0) {
      callback?.();
      return;
    }

    event.preventDefault();
    if (callback) {
      setDemoNotice(null);
      callback();
      return;
    }

    setDemoNotice(
      `Ação demonstrativa "${label || "Ação"}": conecte callback ou URL de destino.`
    );
  };

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <Card
          size={isCompact ? "sm" : "default"}
          data-empty-preset={preset}
          data-variant={variant}
          className="min-w-0 border-dashed"
        >
          <CardContent
            role="status"
            aria-label={
              typeof resolvedTitle === "string" && resolvedTitle.trim()
                ? resolvedTitle
                : "Estado vazio"
            }
            className={cn(
              "flex min-w-0",
              isCompact
                ? "flex-col items-start justify-between gap-4 py-4 @min-[560px]/section:flex-row @min-[560px]/section:items-center"
                : "flex-col items-center justify-center gap-4 py-10 text-center"
            )}
          >
            <div
              className={cn(
                "flex min-w-0",
                isCompact
                  ? "items-start gap-3.5"
                  : "flex-col items-center gap-3"
              )}
            >
              <span
                aria-hidden="true"
                data-empty-icon={resolvedIcon}
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-2xl border border-border bg-muted/40 text-muted-foreground",
                  isCompact ? "size-10" : "size-12"
                )}
              >
                <PuckIcon
                  name={resolvedIcon}
                  className={isCompact ? "size-4" : "size-5"}
                />
              </span>

              <div
                className={cn(
                  "min-w-0 space-y-1.5",
                  !isCompact && "max-w-md"
                )}
              >
                <div
                  className={cn(
                    "flex flex-wrap items-center gap-2",
                    !isCompact && "justify-center"
                  )}
                >
                  <h3 className="font-heading text-base font-semibold text-foreground break-words">
                    {resolvedTitle}
                  </h3>
                  {badgeLabel ? (
                    <Badge variant="secondary" className="h-5 px-2 text-[11px]">
                      {badgeLabel}
                    </Badge>
                  ) : null}
                </div>

                {resolvedDescription ? (
                  <p className="text-sm text-muted-foreground break-words">
                    {resolvedDescription}
                  </p>
                ) : null}
              </div>
            </div>

            {primaryActionLabel || secondaryActionLabel ? (
              <div
                className={cn(
                  "flex flex-wrap items-center gap-2",
                  isCompact ? "shrink-0" : "justify-center pt-1"
                )}
              >
                {primaryActionLabel ? (
                  primaryActionUrl &&
                  primaryActionUrl.trim().length > 0 &&
                  !isEditorMode ? (
                    <RichButton asChild size="sm" tone={primaryActionTone}>
                      <a
                        href={primaryActionUrl}
                        onClick={(event) =>
                          handleActionClick(
                            event,
                            "primary",
                            primaryActionUrl,
                            primaryActionLabel
                          )
                        }
                      >
                        {primaryActionLabel}
                      </a>
                    </RichButton>
                  ) : (
                    <RichButton
                      type="button"
                      size="sm"
                      tone={primaryActionTone}
                      onClick={(event) =>
                        handleActionClick(
                          event,
                          "primary",
                          undefined,
                          primaryActionLabel
                        )
                      }
                    >
                      {primaryActionLabel}
                    </RichButton>
                  )
                ) : null}

                {secondaryActionLabel ? (
                  secondaryActionUrl &&
                  secondaryActionUrl.trim().length > 0 &&
                  !isEditorMode ? (
                    <Button asChild variant="outline" size="sm">
                      <a
                        href={secondaryActionUrl}
                        onClick={(event) =>
                          handleActionClick(
                            event,
                            "secondary",
                            secondaryActionUrl,
                            secondaryActionLabel
                          )
                        }
                      >
                        {secondaryActionLabel}
                      </a>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(event) =>
                        handleActionClick(
                          event,
                          "secondary",
                          undefined,
                          secondaryActionLabel
                        )
                      }
                    >
                      {secondaryActionLabel}
                    </Button>
                  )
                ) : null}
              </div>
            ) : null}

            {demoNotice ? (
              <p
                role="status"
                data-slot="empty-state-demo-status"
                className="w-full rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-center text-xs text-muted-foreground"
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
