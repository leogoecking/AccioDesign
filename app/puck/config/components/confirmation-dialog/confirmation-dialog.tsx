import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { cn } from "cn";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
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
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { PuckIcon, type IconName } from "~/puck/components/icon";
import {
  useEditorOverlayRef,
  useIsEditorMode,
} from "~/puck/context/is-editor-mode-context";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type ConfirmationDialogVariant = "neutral" | "destructive";

export interface ConfirmationDialogViewProps {
  triggerLabel: string;
  triggerTone?: RichButtonTone;
  variant: ConfirmationDialogVariant;
  icon?: IconName;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  previewInEditor?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  padding?: CompoundContainerProps["padding"];
  onConfirm?: () => void;
  onCancel?: () => void;
  onOpenChange?: (open: boolean) => void;
}

export const ConfirmationDialog = ({
  triggerLabel = "Solicitar confirmação",
  triggerTone,
  variant = "destructive",
  icon = "none",
  title,
  description,
  confirmLabel = "Confirmar ação",
  cancelLabel = "Cancelar",
  previewInEditor = true,
  open,
  defaultOpen = false,
  disabled = false,
  padding,
  onConfirm,
  onCancel,
  onOpenChange,
}: ConfirmationDialogViewProps) => {
  const isEditorMode = useIsEditorMode();
  const overlayRef = useEditorOverlayRef();
  const isPuckCanvas = isEditorMode && Boolean(overlayRef);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(
    null
  );
  const [internalOpen, setInternalOpen] = useState<boolean>(
    Boolean(defaultOpen)
  );
  const [demoOutcome, setDemoOutcome] = useState<string | null>(null);
  const dialogId = useId();

  useIsomorphicLayoutEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;
    const themeRoot = node.closest<HTMLElement>("[data-accio-theme]");
    setPortalContainer(themeRoot ?? node.ownerDocument?.body ?? null);
  }, []);

  const isControlled = open !== undefined;
  const resolvedOpen = isControlled ? Boolean(open) : internalOpen;
  const isDestructive = variant === "destructive";
  const resolvedTriggerTone: RichButtonTone =
    triggerTone ?? (isDestructive ? "destructive" : "primary");
  const useCustomIcon = Boolean(icon && icon !== "none");

  const setDialogOpen = (nextOpen: boolean) => {
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const handleConfirm = () => {
    if (isPuckCanvas) return;
    if (onConfirm) {
      setDemoOutcome(null);
      onConfirm();
    } else {
      setDemoOutcome(
        "Confirmação demonstrativa registrada; nenhuma ação real foi executada. Conecte onConfirm ao sistema de destino."
      );
    }
  };

  const handleCancel = () => {
    if (isPuckCanvas) return;
    setDemoOutcome("Ação cancelada sem alterações.");
    onCancel?.();
  };

  const dialogIcon = useCustomIcon ? (
    <PuckIcon name={icon} className="size-4 shrink-0" />
  ) : isDestructive ? (
    <ShieldAlert className="size-4 shrink-0 text-destructive" aria-hidden="true" />
  ) : (
    <AlertTriangle className="size-4 shrink-0 text-primary" aria-hidden="true" />
  );

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <div ref={wrapperRef} className="w-full min-w-0">
          <Card size="sm" data-dialog-variant={variant} className="min-w-0">
            <CardHeader>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  {dialogIcon}
                  <CardTitle className="truncate">{title}</CardTitle>
                </div>
                {description ? (
                  <CardDescription>{description}</CardDescription>
                ) : null}
              </div>
              <CardAction>
                <Badge variant={isDestructive ? "destructive" : "secondary"}>
                  {isDestructive ? "Confirmação crítica" : "Confirmação"}
                </Badge>
              </CardAction>
            </CardHeader>

            <CardContent className="min-w-0 space-y-3">
              {isPuckCanvas ? (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <RichButton
                      type="button"
                      tone={resolvedTriggerTone}
                      size="sm"
                      disabled={disabled}
                      data-slot="confirmation-trigger"
                      onClick={(event) => event.preventDefault()}
                    >
                      {triggerLabel}
                    </RichButton>
                    <span className="text-xs text-muted-foreground">
                      Prévia segura ativa no editor (diálogo real abre em Experimentar/Apresentar).
                    </span>
                  </div>

                  {previewInEditor ? (
                    <div
                      data-slot="confirmation-editor-preview"
                      className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
                    >
                      <div className="space-y-1">
                        <p className="font-heading text-sm font-semibold text-foreground break-words">
                          {title}
                        </p>
                        <p className="text-xs text-muted-foreground break-words">
                          {description}
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          tabIndex={-1}
                          onClick={(event) => event.preventDefault()}
                        >
                          {cancelLabel}
                        </Button>
                        <RichButton
                          type="button"
                          tone={isDestructive ? "destructive" : "primary"}
                          size="sm"
                          tabIndex={-1}
                          onClick={(event) => event.preventDefault()}
                        >
                          {confirmLabel}
                        </RichButton>
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <AlertDialog
                  open={resolvedOpen}
                  onOpenChange={(nextOpen) => {
                    if (!nextOpen && resolvedOpen) {
                      setDialogOpen(false);
                    } else if (nextOpen !== resolvedOpen) {
                      setDialogOpen(nextOpen);
                    }
                  }}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <AlertDialogTrigger asChild>
                      <RichButton
                        type="button"
                        tone={resolvedTriggerTone}
                        size="sm"
                        disabled={disabled}
                        data-slot="confirmation-trigger"
                      >
                        {triggerLabel}
                      </RichButton>
                    </AlertDialogTrigger>
                    <span className="text-xs text-muted-foreground">
                      Interação demonstrativa com suporte a Escape e gerenciamento de foco.
                    </span>
                  </div>

                  <AlertDialogContent
                    container={portalContainer}
                    aria-describedby={`${dialogId}-desc`}
                    onEscapeKeyDown={() => {
                      setDemoOutcome("Diálogo fechado via tecla Escape.");
                      onCancel?.();
                    }}
                  >
                    <AlertDialogHeader>
                      <div className="flex items-center justify-center gap-2 sm:justify-start">
                        {dialogIcon}
                        <AlertDialogTitle>{title}</AlertDialogTitle>
                      </div>
                    </AlertDialogHeader>

                    <div
                      data-slot="confirmation-dialog-body"
                      className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1"
                    >
                      <AlertDialogDescription id={`${dialogId}-desc`}>
                        {description}
                      </AlertDialogDescription>

                      <p className="rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                        Confirmação demonstrativa: conecte <code>onConfirm</code> para executar a operação real no sistema.
                      </p>
                    </div>

                    <AlertDialogFooter>
                      <AlertDialogCancel asChild>
                        <Button
                          type="button"
                          variant="outline"
                          data-slot="confirmation-cancel"
                          onClick={handleCancel}
                        >
                          {cancelLabel}
                        </Button>
                      </AlertDialogCancel>
                      <AlertDialogAction asChild>
                        <RichButton
                          type="button"
                          tone={isDestructive ? "destructive" : "primary"}
                          data-slot="confirmation-confirm"
                          onClick={handleConfirm}
                        >
                          {confirmLabel}
                        </RichButton>
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}

              {demoOutcome ? (
                <p
                  role="status"
                  data-slot="confirmation-demo-status"
                  className={cn(
                    "rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
                  )}
                >
                  {demoOutcome}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </ErrorBoundary>
    </CompoundContainer>
  );
};
