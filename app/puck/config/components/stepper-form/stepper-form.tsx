import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ListOrdered } from "lucide-react";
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
import { RichButton } from "~/components/ui/rich-button";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import type { VisualSlot } from "~/puck/components/visual-slot";
import {
  useEditorOverlayRef,
  useIsEditorMode,
} from "~/puck/context/is-editor-mode-context";

export interface StepperFormStep {
  id: string;
  title: string;
  description?: string;
  content: VisualSlot;
}

export interface StepperFormViewProps {
  title: string;
  description?: string;
  badgeLabel?: string;
  steps: StepperFormStep[];
  activeStep?: number;
  defaultStep?: number;
  allowStepClick?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  completeLabel?: string;
  emptyMessage?: string;
  padding?: CompoundContainerProps["padding"];
  onStepChange?: (index: number, step: StepperFormStep) => void;
  onNextStep?: (fromIndex: number, toIndex: number) => void;
  onPreviousStep?: (fromIndex: number, toIndex: number) => void;
  onComplete?: (payload: { totalSteps: number; stepIds: string[] }) => void;
}

function clampStepIndex(index: number, totalSteps: number): number {
  if (totalSteps <= 0 || !Number.isFinite(index)) return 0;
  return Math.min(totalSteps - 1, Math.max(0, Math.floor(index)));
}

export const StepperForm = ({
  title,
  description,
  badgeLabel,
  steps = [],
  activeStep,
  defaultStep = 0,
  allowStepClick = true,
  previousLabel = "Etapa anterior",
  nextLabel = "Próxima etapa",
  completeLabel = "Concluir fluxo",
  emptyMessage = "Nenhuma etapa configurada neste fluxo.",
  padding,
  onStepChange,
  onNextStep,
  onPreviousStep,
  onComplete,
}: StepperFormViewProps) => {
  const isEditorMode = useIsEditorMode();
  const overlayRef = useEditorOverlayRef();
  const baseId = useId();
  const safeSteps = Array.isArray(steps) ? steps : [];
  const stepButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [internalStep, setInternalStep] = useState<number>(() =>
    clampStepIndex(defaultStep, safeSteps.length)
  );
  const [demoCompletedNotice, setDemoCompletedNotice] = useState<string | null>(
    null
  );

  const isControlled = activeStep !== undefined;
  const currentStep = clampStepIndex(
    isControlled ? activeStep : internalStep,
    safeSteps.length
  );

  const goToStep = (
    nextIndex: number,
    direction: "next" | "prev" | "jump"
  ) => {
    if (safeSteps.length === 0) return;
    const target = clampStepIndex(nextIndex, safeSteps.length);
    if (target === currentStep) return;

    if (!isControlled) {
      setInternalStep(target);
    }
    setDemoCompletedNotice(null);

    if (isEditorMode) return;

    if (direction === "next") {
      onNextStep?.(currentStep, target);
    } else if (direction === "prev") {
      onPreviousStep?.(currentStep, target);
    }
    onStepChange?.(target, safeSteps[target]);
  };

  const handleStepKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const enabledIndices = safeSteps
      .map((_step, idx) =>
        isEditorMode || allowStepClick || idx <= currentStep ? idx : -1
      )
      .filter((idx) => idx >= 0);

    if (enabledIndices.length <= 1) return;
    const pos = enabledIndices.indexOf(index);
    if (pos < 0) return;

    let targetIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      targetIndex = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      targetIndex =
        enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === "Home") {
      targetIndex = enabledIndices[0];
    } else if (event.key === "End") {
      targetIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIndex !== null) {
      event.preventDefault();
      stepButtonRefs.current[targetIndex]?.focus();
    }
  };

  const handleComplete = () => {
    if (isEditorMode || safeSteps.length === 0) return;
    const payload = {
      totalSteps: safeSteps.length,
      stepIds: safeSteps.map((step, index) => step.id || `etapa-${index + 1}`),
    };
    if (onComplete) {
      setDemoCompletedNotice(null);
      onComplete(payload);
      return;
    }
    setDemoCompletedNotice(
      "Conclusão demonstrativa registrada; os dados preenchidos permanecem preservados entre as etapas. Conecte onComplete no sistema de destino."
    );
  };

  const progressPct =
    safeSteps.length > 0
      ? Math.round(((currentStep + 1) / safeSteps.length) * 100)
      : 0;
  const isLastStep = currentStep >= safeSteps.length - 1;

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <Card className="min-w-0">
          <CardHeader>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <ListOrdered
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <CardTitle className="truncate">{title}</CardTitle>
              </div>
              {description ? (
                <CardDescription>{description}</CardDescription>
              ) : null}
            </div>
            {badgeLabel || safeSteps.length > 0 ? (
              <CardAction>
                <Badge variant="secondary" className="tabular-nums">
                  {badgeLabel ||
                    `Etapa ${currentStep + 1} de ${safeSteps.length}`}
                </Badge>
              </CardAction>
            ) : null}
          </CardHeader>

          <CardContent className="min-w-0 space-y-5">
            {safeSteps.length === 0 ? (
              <div
                role="status"
                className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 py-6 text-center"
              >
                <p className="max-w-xs text-xs text-muted-foreground">
                  {emptyMessage}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <div
                    role="progressbar"
                    aria-label="Progresso das etapas"
                    aria-valuemin={1}
                    aria-valuemax={safeSteps.length}
                    aria-valuenow={currentStep + 1}
                    aria-valuetext={`Etapa ${currentStep + 1} de ${safeSteps.length}`}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      style={{ width: `${progressPct}%` }}
                      className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out motion-reduce:transition-none"
                    />
                  </div>

                  <nav aria-label="Etapas do formulário">
                    <ol className="grid grid-cols-1 gap-2 @min-[640px]/section:grid-cols-3">
                      {safeSteps.map((step, index) => {
                        const stepKey = step.id || `etapa-${index}`;
                        const isActive = index === currentStep;
                        const isCompleted = index < currentStep;
                        const canClick =
                          isEditorMode || allowStepClick || index <= currentStep;

                        return (
                          <li key={stepKey} className="min-w-0">
                            <button
                              ref={(element) => {
                                stepButtonRefs.current[index] = element;
                                return overlayRef?.(element);
                              }}
                              type="button"
                              id={`${baseId}-step-${stepKey}`}
                              data-slot="stepper-step-trigger"
                              data-step-index={index}
                              aria-controls={`${baseId}-panel-${stepKey}`}
                              aria-current={isActive ? "step" : undefined}
                              disabled={!canClick}
                              onKeyDown={(event) => handleStepKeyDown(event, index)}
                              onClick={() =>
                                goToStep(
                                  index,
                                  index > currentStep ? "next" : "prev"
                                )
                              }
                              className={cn(
                                "flex w-full min-w-0 items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transition-none",
                                isActive
                                  ? "border-primary bg-primary/5 text-foreground"
                                  : isCompleted
                                    ? "border-border bg-muted/30 text-foreground hover:bg-muted/50"
                                    : "border-border bg-background text-muted-foreground hover:bg-muted/30"
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
                                  isActive
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : isCompleted
                                      ? "border-primary/40 bg-primary/15 text-primary"
                                      : "border-border bg-muted text-muted-foreground"
                                )}
                              >
                                {isCompleted ? (
                                  <Check className="size-3.5" />
                                ) : (
                                  index + 1
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-semibold">
                                  {step.title || `Etapa ${index + 1}`}
                                </span>
                                {step.description ? (
                                  <span className="block truncate text-[11px] text-muted-foreground">
                                    {step.description}
                                  </span>
                                ) : null}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </nav>
                </div>

                <div className="min-w-0 rounded-xl border border-border/80 bg-muted/10 p-4">
                  {safeSteps.map((step, index) => {
                    const stepKey = step.id || `etapa-${index}`;
                    const isActive = index === currentStep;
                    const Content = step.content;

                    return (
                      <section
                        key={stepKey}
                        role="region"
                        id={`${baseId}-panel-${stepKey}`}
                        aria-labelledby={`${baseId}-step-${stepKey}`}
                        data-slot="stepper-panel"
                        data-step-index={index}
                        hidden={!isActive}
                        aria-hidden={!isActive}
                        className={cn("min-w-0 space-y-3", !isActive && "hidden")}
                      >
                        {Content ? (
                          <Content className="flex min-h-20 flex-col gap-4" />
                        ) : (
                          <div
                            role="status"
                            className="flex min-h-20 items-center justify-center rounded-lg border border-dashed border-border bg-background/70 px-4 py-5 text-center"
                          >
                            <p className="text-xs text-muted-foreground">
                              Adicione blocos ao slot desta etapa no editor Puck.
                            </p>
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>

                {demoCompletedNotice ? (
                  <p
                    role="status"
                    data-slot="stepper-demo-status"
                    className="rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
                  >
                    {demoCompletedNotice}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <Button
                    ref={overlayRef}
                    type="button"
                    variant="outline"
                    size="sm"
                    data-slot="stepper-prev"
                    disabled={currentStep === 0}
                    onClick={() => goToStep(currentStep - 1, "prev")}
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span>{previousLabel}</span>
                  </Button>

                  <div className="flex items-center gap-2">
                    {!isLastStep ? (
                      <RichButton
                        ref={overlayRef}
                        type="button"
                        tone="primary"
                        size="sm"
                        data-slot="stepper-next"
                        onClick={() => goToStep(currentStep + 1, "next")}
                      >
                        <span>{nextLabel}</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </RichButton>
                    ) : (
                      <RichButton
                        type="button"
                        tone="primary"
                        size="sm"
                        data-slot="stepper-complete"
                        onClick={handleComplete}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>{completeLabel}</span>
                      </RichButton>
                    )}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </ErrorBoundary>
    </CompoundContainer>
  );
};
