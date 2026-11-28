import { useId, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "cn";
import { AnimatedCheckbox } from "~/components/ui/animated-checkbox";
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
import { LabelInput } from "~/components/ui/label-input";
import { RichButton, type RichButtonTone } from "~/components/ui/rich-button";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";

export type AuthFormMode = "login" | "register" | "recovery";

export type AuthFormFieldScope =
  | "all"
  | "auth"
  | "login"
  | "register"
  | "recovery";

export interface AuthFormField {
  id?: string;
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  placeholder?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  appliesTo?: AuthFormFieldScope;
}

export interface AuthFormSubmitPayload {
  mode: AuthFormMode;
  values: Record<string, string>;
  rememberMe: boolean;
}

export interface AuthFormViewProps {
  mode: AuthFormMode;
  allowModeSwitch?: boolean;
  variant?: "default" | "compact";
  title: string;
  description?: string;
  badgeLabel?: string;
  fields: AuthFormField[];
  showRememberMe?: boolean;
  rememberMeLabel?: string;
  rememberMe?: boolean;
  defaultRememberMe?: boolean;
  primaryButtonLabel?: string;
  primaryButtonTone?: RichButtonTone;
  secondaryButtonLabel?: string;
  secondaryButtonUrl?: string;
  disabled?: boolean;
  errorMessage?: string;
  statusMessage?: string;
  emptyMessage?: string;
  padding?: CompoundContainerProps["padding"];
  onModeChange?: (mode: AuthFormMode) => void;
  onRememberMeChange?: (checked: boolean) => void;
  onSubmit?: (payload: AuthFormSubmitPayload) => void;
  onSecondaryAction?: (mode: AuthFormMode) => void;
}

const MODE_OPTIONS: Array<{ value: AuthFormMode; label: string }> = [
  { value: "login", label: "Entrar" },
  { value: "register", label: "Cadastrar" },
  { value: "recovery", label: "Recuperar" },
];

const DEFAULT_PRIMARY_LABELS: Record<AuthFormMode, string> = {
  login: "Entrar no sistema",
  register: "Criar conta",
  recovery: "Enviar instruções",
};

function isFieldVisibleInMode(
  appliesTo: AuthFormFieldScope | undefined,
  mode: AuthFormMode
): boolean {
  const scope = appliesTo ?? "all";
  if (scope === "all") return true;
  if (scope === "auth") return mode === "login" || mode === "register";
  return scope === mode;
}

const HTML_EMAIL_LOCAL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const HTML_EMAIL_LABEL_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;

export function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.length > 254 ||
    /\s/.test(trimmed) ||
    trimmed.includes("..") ||
    trimmed.endsWith(".")
  ) {
    return false;
  }

  const parts = trimmed.split("@");
  if (parts.length !== 2) return false;
  const [localPart, domainPart] = parts;

  if (
    !localPart ||
    localPart.length > 64 ||
    localPart.startsWith(".") ||
    localPart.endsWith(".") ||
    !HTML_EMAIL_LOCAL_PATTERN.test(localPart)
  ) {
    return false;
  }

  if (!domainPart || domainPart.length > 253 || domainPart.startsWith(".")) {
    return false;
  }

  const domainLabels = domainPart.split(".");
  if (
    domainLabels.length < 2 ||
    domainLabels.some((label) => !HTML_EMAIL_LABEL_PATTERN.test(label))
  ) {
    return false;
  }

  const tld = domainLabels.at(-1) ?? "";
  return tld.length >= 2;
}

export interface AuthFormValidationResult {
  errors: Record<string, string>;
  values: Record<string, string>;
  firstInvalidName: string | null;
}

export function validateAuthFormSubmission(
  visibleFields: AuthFormField[],
  fieldValues: Record<string, string>,
  formDisabled = false
): AuthFormValidationResult {
  const errors: Record<string, string> = {};
  const values: Record<string, string> = {};
  let firstInvalidName: string | null = null;

  for (const field of visibleFields) {
    if (formDisabled || Boolean(field.disabled)) {
      continue;
    }

    const value = fieldValues[field.name] ?? "";
    values[field.name] = value;

    const trimmed = value.trim();
    if (field.required && trimmed.length === 0) {
      errors[field.name] = `Informe o campo ${field.label.toLowerCase()}.`;
      if (!firstInvalidName) {
        firstInvalidName = field.name;
      }
      continue;
    }

    if (
      field.type === "email" &&
      trimmed.length > 0 &&
      !isValidEmailAddress(trimmed)
    ) {
      errors[field.name] =
        `Informe um endereço de e-mail válido em ${field.label.toLowerCase()}.`;
      if (!firstInvalidName) {
        firstInvalidName = field.name;
      }
    }
  }

  return { errors, values, firstInvalidName };
}

export const AuthForm = ({
  mode = "login",
  allowModeSwitch = true,
  variant = "default",
  title,
  description,
  badgeLabel,
  fields = [],
  showRememberMe = true,
  rememberMeLabel = "Manter sessão conectada neste dispositivo",
  rememberMe,
  defaultRememberMe = false,
  primaryButtonLabel,
  primaryButtonTone = "primary",
  secondaryButtonLabel,
  secondaryButtonUrl,
  disabled = false,
  errorMessage,
  statusMessage,
  emptyMessage = "Nenhum campo configurado para esta modalidade.",
  padding,
  onModeChange,
  onRememberMeChange,
  onSubmit,
  onSecondaryAction,
}: AuthFormViewProps) => {
  const isEditorMode = useIsEditorMode();
  const baseId = useId();
  const safeFields = Array.isArray(fields) ? fields : [];

  const [modeState, setModeState] = useState<{
    propMode: AuthFormMode;
    activeMode: AuthFormMode;
  }>(() => ({ propMode: mode, activeMode: mode }));

  if (modeState.propMode !== mode) {
    setModeState({ propMode: mode, activeMode: mode });
  }

  const activeMode = modeState.activeMode;

  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [internalRememberMe, setInternalRememberMe] = useState<boolean>(
    Boolean(defaultRememberMe)
  );
  const [demoFeedback, setDemoFeedback] = useState<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const resolvedRememberMe =
    rememberMe !== undefined ? rememberMe : internalRememberMe;

  const visibleFields = safeFields.filter((field) =>
    isFieldVisibleInMode(field.appliesTo, activeMode)
  );

  const resolvedPrimaryLabel =
    activeMode === mode && primaryButtonLabel?.trim()
      ? primaryButtonLabel
      : DEFAULT_PRIMARY_LABELS[activeMode];

  const handleModeSwitch = (nextMode: AuthFormMode) => {
    setModeState({ propMode: mode, activeMode: nextMode });
    setFieldErrors({});
    setDemoFeedback(null);
    if (!isEditorMode) {
      onModeChange?.(nextMode);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isEditorMode || disabled) {
      return;
    }

    const { errors, values, firstInvalidName } = validateAuthFormSubmission(
      visibleFields,
      fieldValues,
      disabled
    );

    setFieldErrors(errors);

    if (firstInvalidName) {
      setDemoFeedback(null);
      inputRefs.current[firstInvalidName]?.focus();
      return;
    }

    if (onSubmit) {
      setDemoFeedback(null);
      onSubmit({
        mode: activeMode,
        values,
        rememberMe: resolvedRememberMe,
      });
      return;
    }

    setDemoFeedback(
      `Submissão demonstrativa (${MODE_OPTIONS.find((opt) => opt.value === activeMode)?.label ?? activeMode}): conecte o callback onSubmit ao fluxo de autenticação do sistema.`
    );
  };

  const handleSecondaryClick = (event: React.MouseEvent<HTMLElement>) => {
    if (isEditorMode || disabled) {
      event.preventDefault();
      return;
    }
    if (secondaryButtonUrl) {
      onSecondaryAction?.(activeMode);
      return;
    }
    event.preventDefault();
    if (onSecondaryAction) {
      onSecondaryAction(activeMode);
      return;
    }
    if (allowModeSwitch) {
      handleModeSwitch(activeMode === "login" ? "recovery" : "login");
      return;
    }
    setDemoFeedback(
      "Ação secundária demonstrativa: conecte onSecondaryAction ou uma URL de destino."
    );
  };

  const isCompact = variant === "compact";

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <div className="flex w-full min-w-0 justify-center">
          <Card
            size={isCompact ? "sm" : "default"}
            data-variant={variant}
            data-auth-mode={activeMode}
            className={cn(
              "w-full min-w-0",
              isCompact ? "max-w-sm" : "max-w-md"
            )}
          >
            <CardHeader className={isCompact ? "gap-1" : undefined}>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck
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

            <CardContent
              className={cn("min-w-0", isCompact ? "space-y-3" : "space-y-4")}
            >
              {allowModeSwitch ? (
                <div
                  role="group"
                  aria-label="Modalidade de acesso"
                  className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/40 p-1"
                >
                  {MODE_OPTIONS.map((option) => {
                    const selected = activeMode === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        data-slot="auth-mode-tab"
                        data-mode={option.value}
                        aria-pressed={selected}
                        disabled={disabled}
                        onClick={() => handleModeSwitch(option.value)}
                        className={cn(
                          "min-w-0 truncate whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 @min-[420px]/section:px-2 @min-[420px]/section:text-xs motion-reduce:transition-none",
                          selected
                            ? "bg-background text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {errorMessage ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                >
                  {errorMessage}
                </div>
              ) : null}

              {statusMessage ? (
                <div
                  role="status"
                  className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
                >
                  {statusMessage}
                </div>
              ) : null}

              {visibleFields.length === 0 ? (
                <div
                  role="status"
                  className="flex min-h-24 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 py-5 text-center"
                >
                  <p className="max-w-xs text-xs text-muted-foreground">
                    {emptyMessage}
                  </p>
                </div>
              ) : (
                <form
                  noValidate
                  onSubmit={handleSubmit}
                  className={cn(
                    "flex flex-col",
                    isCompact ? "gap-3" : "gap-3.5"
                  )}
                >
                  {visibleFields.map((field, index) => {
                    const key = field.id || `${field.name}-${index}`;
                    const value = fieldValues[field.name] ?? "";
                    const isFieldDisabled = disabled || Boolean(field.disabled);
                    return (
                      <LabelInput
                        key={key}
                        ref={(el) => {
                          inputRefs.current[field.name] = el;
                        }}
                        id={`${baseId}-${field.name}`}
                        name={field.name}
                        label={field.label}
                        type={field.type ?? "text"}
                        placeholder={field.placeholder}
                        helperText={field.helperText}
                        error={fieldErrors[field.name]}
                        required={Boolean(field.required)}
                        disabled={isFieldDisabled}
                        value={value}
                        autoComplete={
                          field.type === "password"
                            ? activeMode === "register"
                              ? "new-password"
                              : "current-password"
                            : field.type === "email"
                              ? "email"
                              : "off"
                        }
                        onChange={(event) => {
                          const nextVal = event.target.value;
                          setFieldValues((prev) => ({
                            ...prev,
                            [field.name]: nextVal,
                          }));
                          if (fieldErrors[field.name]) {
                            setFieldErrors((prev) => {
                              const copy = { ...prev };
                              delete copy[field.name];
                              return copy;
                            });
                          }
                        }}
                      />
                    );
                  })}

                  {showRememberMe && activeMode === "login" ? (
                    <AnimatedCheckbox
                      id={`${baseId}-remember`}
                      name="rememberMe"
                      label={rememberMeLabel}
                      checked={resolvedRememberMe}
                      disabled={disabled}
                      onCheckedChange={(checked) => {
                        if (isEditorMode || disabled) return;
                        if (rememberMe === undefined) {
                          setInternalRememberMe(checked);
                        }
                        onRememberMeChange?.(checked);
                      }}
                    />
                  ) : null}

                  <div className="flex flex-col gap-2 pt-1">
                    <RichButton
                      type="submit"
                      tone={primaryButtonTone}
                      size={isCompact ? "sm" : "default"}
                      disabled={disabled}
                      className="w-full"
                    >
                      {resolvedPrimaryLabel}
                    </RichButton>

                    {secondaryButtonLabel ? (
                      secondaryButtonUrl && !disabled && !isEditorMode ? (
                        <Button
                          asChild
                          variant="ghost"
                          size={isCompact ? "sm" : "default"}
                          className="w-full"
                        >
                          <a
                            href={secondaryButtonUrl}
                            onClick={handleSecondaryClick}
                          >
                            {secondaryButtonLabel}
                          </a>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size={isCompact ? "sm" : "default"}
                          disabled={disabled}
                          onClick={handleSecondaryClick}
                          className="w-full"
                        >
                          {secondaryButtonLabel}
                        </Button>
                      )
                    ) : null}
                  </div>
                </form>
              )}

              {demoFeedback ? (
                <p
                  role="status"
                  data-slot="auth-demo-status"
                  className="rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
                >
                  {demoFeedback}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </ErrorBoundary>
    </CompoundContainer>
  );
};
