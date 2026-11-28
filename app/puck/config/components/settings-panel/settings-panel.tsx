import { Fragment, useId, useState } from "react";
import { Settings2 } from "lucide-react";
import { cn } from "cn";
import { AnimatedCheckbox } from "~/components/ui/animated-checkbox";
import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { RichButton } from "~/components/ui/rich-button";
import { Separator } from "~/components/ui/separator";
import { Switch } from "~/components/ui/switch";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";

export type SettingsControlType = "switch" | "checkbox" | "select";
export type SettingsOptionValue = boolean | string;

export interface SettingsOptionItem {
  id: string;
  label: string;
  description?: string;
  controlType: SettingsControlType;
  checked?: boolean;
  value?: string;
  options?: string | Array<{ label: string; value: string }>;
  disabled?: boolean;
}

export interface SettingsSection {
  id: string;
  title: string;
  description?: string;
  items: SettingsOptionItem[];
}

export interface SettingsPanelViewProps {
  title: string;
  description?: string;
  badgeLabel?: string;
  sections: SettingsSection[];
  values?: Record<string, SettingsOptionValue>;
  showSaveAction?: boolean;
  saveButtonLabel?: string;
  emptyMessage?: string;
  padding?: CompoundContainerProps["padding"];
  onValueChange?: (
    id: string,
    value: SettingsOptionValue,
    allValues: Record<string, SettingsOptionValue>
  ) => void;
  onSave?: (allValues: Record<string, SettingsOptionValue>) => void;
}

export interface SettingsPanelState {
  externalById: Record<string, SettingsOptionValue>;
  overrides: Record<string, SettingsOptionValue>;
}

export function parseSelectOptions(
  options?: string | Array<{ label: string; value: string }>
): Array<{ label: string; value: string }> {
  if (Array.isArray(options)) {
    return options
      .filter((opt) => opt && (opt.label || opt.value))
      .map((opt) => ({
        label: String(opt.label || opt.value),
        value: String(opt.value || opt.label),
      }));
  }

  if (typeof options !== "string" || options.trim().length === 0) {
    return [];
  }

  return options
    .split(",")
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((entry) => {
      const pipeIndex = entry.indexOf("|");
      if (pipeIndex > 0) {
        const label = entry.slice(0, pipeIndex).trim();
        const value = entry.slice(pipeIndex + 1).trim();
        return { label: label || value, value: value || label };
      }
      return { label: entry, value: entry };
    });
}

function resolveOptionKey(
  item: SettingsOptionItem,
  sectionIdx: number,
  itemIdx: number
): string {
  return item.id?.trim() || `${sectionIdx}-${itemIdx}-${item.label}`;
}

export function buildExternalSettingsMap(
  sections: SettingsSection[]
): Record<string, SettingsOptionValue> {
  const result: Record<string, SettingsOptionValue> = {};
  const safeSections = Array.isArray(sections) ? sections : [];

  safeSections.forEach((section, sectionIdx) => {
    const items = Array.isArray(section.items) ? section.items : [];
    items.forEach((item, itemIdx) => {
      const key = resolveOptionKey(item, sectionIdx, itemIdx);
      if (item.controlType === "select") {
        const parsed = parseSelectOptions(item.options);
        result[key] = item.value ?? parsed[0]?.value ?? "";
      } else {
        result[key] = Boolean(item.checked);
      }
    });
  });

  return result;
}

function areMapsEqual(
  a: Record<string, SettingsOptionValue>,
  b: Record<string, SettingsOptionValue>
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.hasOwn(b, key) || a[key] !== b[key]) {
      return false;
    }
  }
  return true;
}

export function reconcileSettingsState(
  prevState: SettingsPanelState,
  nextExternalById: Record<string, SettingsOptionValue>
): SettingsPanelState {
  if (areMapsEqual(prevState.externalById, nextExternalById)) {
    return prevState;
  }

  const nextOverrides: Record<string, SettingsOptionValue> = {};
  for (const [key, overrideVal] of Object.entries(prevState.overrides)) {
    if (
      Object.hasOwn(nextExternalById, key) &&
      Object.hasOwn(prevState.externalById, key) &&
      prevState.externalById[key] === nextExternalById[key] &&
      overrideVal !== nextExternalById[key]
    ) {
      nextOverrides[key] = overrideVal;
    }
  }

  return {
    externalById: nextExternalById,
    overrides: nextOverrides,
  };
}

export const SettingsPanel = ({
  title,
  description,
  badgeLabel,
  sections = [],
  values,
  showSaveAction = true,
  saveButtonLabel = "Salvar preferências",
  emptyMessage = "Nenhuma seção de configurações disponível.",
  padding,
  onValueChange,
  onSave,
}: SettingsPanelViewProps) => {
  const isEditorMode = useIsEditorMode();
  const baseId = useId();
  const safeSections = Array.isArray(sections) ? sections : [];
  const externalById = buildExternalSettingsMap(safeSections);

  const [state, setState] = useState<SettingsPanelState>(() => ({
    externalById,
    overrides: {},
  }));
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const syncedState = reconcileSettingsState(state, externalById);
  if (syncedState !== state) {
    setState(syncedState);
  }

  const resolvedValues: Record<string, SettingsOptionValue> = {};
  for (const [key, externalVal] of Object.entries(syncedState.externalById)) {
    if (values && Object.hasOwn(values, key)) {
      resolvedValues[key] = values[key];
    } else if (Object.hasOwn(syncedState.overrides, key)) {
      resolvedValues[key] = syncedState.overrides[key];
    } else {
      resolvedValues[key] = externalVal;
    }
  }

  const handleUpdate = (key: string, nextValue: SettingsOptionValue) => {
    const nextSnapshot = { ...resolvedValues, [key]: nextValue };

    if (!values || !Object.hasOwn(values, key)) {
      setState((prev) => {
        const current = reconcileSettingsState(prev, externalById);
        const nextOverrides = { ...current.overrides };
        if (nextValue === current.externalById[key]) {
          delete nextOverrides[key];
        } else {
          nextOverrides[key] = nextValue;
        }
        return {
          externalById: current.externalById,
          overrides: nextOverrides,
        };
      });
    }

    setDemoNotice(null);
    if (!isEditorMode) {
      onValueChange?.(key, nextValue, nextSnapshot);
    }
  };

  const handleSave = () => {
    if (isEditorMode) return;
    if (onSave) {
      setDemoNotice(null);
      onSave(resolvedValues);
      return;
    }
    setDemoNotice(
      "Preferências atualizadas localmente neste preview; conecte onSave para persistir no sistema."
    );
  };

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <Card className="min-w-0">
          <CardHeader>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Settings2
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

          <CardContent className="min-w-0 space-y-5">
            {safeSections.length === 0 ? (
              <div
                role="status"
                className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 py-6 text-center"
              >
                <p className="max-w-xs text-xs text-muted-foreground">
                  {emptyMessage}
                </p>
              </div>
            ) : (
              <div
                role="region"
                aria-label={
                  typeof title === "string" && title.trim()
                    ? title
                    : "Painel de configurações"
                }
                className="flex flex-col gap-5"
              >
                {safeSections.map((section, sectionIdx) => {
                  const sectionItems = Array.isArray(section.items)
                    ? section.items
                    : [];
                  return (
                    <section
                      key={section.id || `sec-${sectionIdx}`}
                      data-settings-section={section.id || `sec-${sectionIdx}`}
                      className="min-w-0 space-y-3"
                    >
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-medium text-foreground">
                          {section.title}
                        </h3>
                        {section.description ? (
                          <p className="text-xs text-muted-foreground">
                            {section.description}
                          </p>
                        ) : null}
                      </div>

                      {sectionItems.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                          Nenhuma opção nesta seção.
                        </p>
                      ) : (
                        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
                          {sectionItems.map((item, itemIdx) => {
                            const key = resolveOptionKey(
                              item,
                              sectionIdx,
                              itemIdx
                            );
                            const controlDomId = `${baseId}-${key}`;
                            const descDomId = `${controlDomId}-desc`;
                            const currentVal = resolvedValues[key];
                            const isDisabled = Boolean(item.disabled);
                            const parsedOptions = parseSelectOptions(
                              item.options
                            );

                            return (
                              <Fragment key={key}>
                                {itemIdx > 0 ? <Separator /> : null}
                                <div
                                  data-setting-item={key}
                                  className={cn(
                                    "flex flex-col gap-3 px-4 py-3 @min-[520px]/section:flex-row @min-[520px]/section:items-center @min-[520px]/section:justify-between",
                                    isDisabled && "bg-muted/20"
                                  )}
                                >
                                  {item.controlType === "checkbox" ? (
                                    <AnimatedCheckbox
                                      id={controlDomId}
                                      label={item.label}
                                      description={item.description}
                                      checked={Boolean(currentVal)}
                                      disabled={isDisabled}
                                      onCheckedChange={(checked) =>
                                        handleUpdate(key, checked)
                                      }
                                      className="w-full"
                                    />
                                  ) : (
                                    <>
                                      <div className="min-w-0 flex-1 space-y-0.5">
                                        <label
                                          htmlFor={controlDomId}
                                          className={cn(
                                            "block text-sm font-medium text-foreground",
                                            isDisabled && "opacity-60"
                                          )}
                                        >
                                          {item.label}
                                        </label>
                                        {item.description ? (
                                          <p
                                            id={descDomId}
                                            className="text-xs text-muted-foreground break-words"
                                          >
                                            {item.description}
                                          </p>
                                        ) : null}
                                      </div>

                                      {item.controlType === "select" ? (
                                        <select
                                          id={controlDomId}
                                          aria-describedby={
                                            item.description
                                              ? descDomId
                                              : undefined
                                          }
                                          disabled={isDisabled}
                                          value={String(currentVal ?? "")}
                                          onChange={(event) =>
                                            handleUpdate(
                                              key,
                                              event.target.value
                                            )
                                          }
                                          className="h-8 w-full min-w-0 shrink-0 rounded-lg border border-input bg-background px-2.5 text-xs font-medium text-foreground shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 @min-[520px]/section:w-48 motion-reduce:transition-none"
                                        >
                                          {parsedOptions.map((opt) => (
                                            <option
                                              key={opt.value}
                                              value={opt.value}
                                            >
                                              {opt.label}
                                            </option>
                                          ))}
                                        </select>
                                      ) : (
                                        <div className="flex shrink-0 items-center justify-end">
                                          <Switch
                                            id={controlDomId}
                                            aria-describedby={
                                              item.description
                                                ? descDomId
                                                : undefined
                                            }
                                            checked={Boolean(currentVal)}
                                            disabled={isDisabled}
                                            onCheckedChange={(checked) =>
                                              handleUpdate(key, checked)
                                            }
                                          />
                                        </div>
                                      )}
                                    </>
                                  )}
                                </div>
                              </Fragment>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            {showSaveAction && safeSections.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-xs text-muted-foreground">
                  Alterações são aplicadas na interface demonstrativa.
                </span>
                <RichButton
                  type="button"
                  size="sm"
                  tone="primary"
                  onClick={handleSave}
                >
                  {saveButtonLabel}
                </RichButton>
              </div>
            ) : null}

            {demoNotice ? (
              <p
                role="status"
                data-slot="settings-demo-status"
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
