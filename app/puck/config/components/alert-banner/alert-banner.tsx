import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { cn } from "cn";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  type AlertVariant,
} from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { RichButton, type RichButtonTone } from "~/components/ui/rich-button";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { PuckIcon, type IconName } from "~/puck/components/icon";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";

export type AlertBannerStatus = "info" | "success" | "warning" | "error";

export interface AlertBannerViewProps {
  status: AlertBannerStatus;
  variant: "default" | "compact";
  title: string;
  description?: string;
  icon?: IconName;
  actionLabel?: string;
  actionUrl?: string;
  actionTone?: RichButtonTone;
  secondaryActionLabel?: string;
  secondaryActionUrl?: string;
  dismissible?: boolean;
  dismissed?: boolean;
  padding?: CompoundContainerProps["padding"];
  onAction?: () => void;
  onSecondaryAction?: () => void;
  onDismiss?: () => void;
}

const STATUS_META: Record<
  AlertBannerStatus,
  {
    variant: AlertVariant;
    label: string;
    role: "alert" | "status";
    Icon: typeof Info;
  }
> = {
  info: {
    variant: "info",
    label: "Informativo",
    role: "status",
    Icon: Info,
  },
  success: {
    variant: "success",
    label: "Sucesso",
    role: "status",
    Icon: CheckCircle2,
  },
  warning: {
    variant: "warning",
    label: "Aviso",
    role: "alert",
    Icon: AlertTriangle,
  },
  error: {
    variant: "destructive",
    label: "Erro",
    role: "alert",
    Icon: AlertCircle,
  },
};

export const AlertBanner = ({
  status = "info",
  variant = "default",
  title,
  description,
  icon = "none",
  actionLabel,
  actionUrl,
  actionTone = "primary",
  secondaryActionLabel,
  secondaryActionUrl,
  dismissible = false,
  dismissed,
  padding,
  onAction,
  onSecondaryAction,
  onDismiss,
}: AlertBannerViewProps) => {
  const isEditorMode = useIsEditorMode();
  const [internalDismissed, setInternalDismissed] = useState(false);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const meta = STATUS_META[status] ?? STATUS_META.info;
  const isControlled = dismissed !== undefined;
  const isHidden = isControlled
    ? Boolean(dismissed)
    : !isEditorMode && internalDismissed;

  if (isControlled && isHidden) {
    return null;
  }

  const isCompact = variant === "compact";
  const StatusIcon = meta.Icon;
  const useCustomIcon = Boolean(icon && icon !== "none");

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

    const callback = kind === "primary" ? onAction : onSecondaryAction;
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
      `Ação demonstrativa "${label || "Ação"}": conecte o callback correspondente no sistema de destino.`
    );
  };

  const handleDismiss = () => {
    if (isEditorMode) return;
    setDemoNotice(null);
    if (!isControlled) {
      setInternalDismissed(true);
    }
    onDismiss?.();
  };

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        {isHidden ? (
          <div
            role="status"
            data-slot="alert-banner-dismissed"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground"
          >
            <span>Banner &ldquo;{typeof title === "string" ? title : meta.label}&rdquo; dispensado nesta prévia.</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-slot="alert-restore"
              onClick={() => setInternalDismissed(false)}
            >
              Restaurar aviso
            </Button>
          </div>
        ) : (
          <Alert
            variant={meta.variant}
            role={meta.role}
            aria-live={meta.role === "alert" ? "assertive" : "polite"}
            data-alert-status={status}
            data-variant={variant}
            className={cn(
              "min-w-0",
              isCompact ? "px-3.5 py-2.5" : "px-4 py-3.5",
              dismissible && "pr-11"
            )}
          >
            {useCustomIcon ? (
              <PuckIcon name={icon} className="size-4 shrink-0" />
            ) : (
              <StatusIcon className="size-4 shrink-0" aria-hidden="true" />
            )}

            <AlertTitle className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words">{title}</span>
              <Badge
                variant={status === "error" ? "destructive" : "secondary"}
                className="h-5 px-2 text-[11px]"
              >
                {meta.label}
              </Badge>
            </AlertTitle>

            {description ? (
              <AlertDescription className={isCompact ? "text-xs" : "text-sm"}>
                <p className="break-words">{description}</p>
              </AlertDescription>
            ) : null}

            {actionLabel || secondaryActionLabel ? (
              <AlertAction>
                {actionLabel ? (
                  actionUrl && actionUrl.trim().length > 0 && !isEditorMode ? (
                    <RichButton
                      asChild
                      size="sm"
                      tone={status === "error" ? "destructive" : actionTone}
                    >
                      <a
                        href={actionUrl}
                        onClick={(event) =>
                          handleActionClick(
                            event,
                            "primary",
                            actionUrl,
                            actionLabel
                          )
                        }
                      >
                        {actionLabel}
                      </a>
                    </RichButton>
                  ) : (
                    <RichButton
                      type="button"
                      size="sm"
                      tone={status === "error" ? "destructive" : actionTone}
                      onClick={(event) =>
                        handleActionClick(
                          event,
                          "primary",
                          undefined,
                          actionLabel
                        )
                      }
                    >
                      {actionLabel}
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
              </AlertAction>
            ) : null}

            {demoNotice ? (
              <p
                role="status"
                data-slot="alert-demo-status"
                className="col-start-2 pt-2 text-xs text-muted-foreground"
              >
                {demoNotice}
              </p>
            ) : null}

            {dismissible ? (
              <button
                type="button"
                data-slot="alert-dismiss"
                aria-label="Dispensar alerta"
                onClick={handleDismiss}
                className="absolute top-2.5 right-2.5 inline-flex size-7 items-center justify-center rounded-md text-current/70 transition-colors hover:bg-muted/60 hover:text-current focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </Alert>
        )}
      </ErrorBoundary>
    </CompoundContainer>
  );
};
