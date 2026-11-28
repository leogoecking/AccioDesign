import type { ComponentConfig, ResolveDataTrigger } from "@puckeditor/core";
import { icon, padding, paddingDefaults } from "~/puck/config/fields";
import {
  EMPTY_STATE_PRESETS,
  EmptyState,
  type EmptyStatePreset,
  type EmptyStateViewProps,
} from "./empty-state";

export type EmptyStateProps = EmptyStateViewProps;

type EmptyStatePresetField =
  | "icon"
  | "badgeLabel"
  | "title"
  | "description"
  | "primaryActionLabel"
  | "secondaryActionLabel";

const PRESET_CONTROLLED_FIELDS: readonly EmptyStatePresetField[] = [
  "icon",
  "badgeLabel",
  "title",
  "description",
  "primaryActionLabel",
  "secondaryActionLabel",
];

function isKnownPresetFieldValue(
  field: EmptyStatePresetField,
  value: unknown
): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.length === 0) return true;
  if (field === "icon" && trimmed === "none") return true;
  return Object.values(EMPTY_STATE_PRESETS).some(
    (preset) => preset[field] === value
  );
}

export function resolveEmptyStatePresetProps(
  props: EmptyStateProps,
  lastProps: EmptyStateProps | null,
  changed: Partial<Record<keyof EmptyStateProps, boolean>> | undefined,
  trigger: ResolveDataTrigger
): EmptyStateProps {
  if (
    trigger !== "replace" ||
    !lastProps ||
    !changed?.preset ||
    lastProps.preset === props.preset
  ) {
    return props;
  }

  const nextPreset: EmptyStatePreset = props.preset ?? "custom";
  if (nextPreset === "custom" || !(nextPreset in EMPTY_STATE_PRESETS)) {
    return props;
  }

  const nextDefaults = EMPTY_STATE_PRESETS[nextPreset];
  const updated: EmptyStateProps = { ...props };

  for (const field of PRESET_CONTROLLED_FIELDS) {
    if (!isKnownPresetFieldValue(field, props[field])) {
      continue;
    }
    if (field === "icon") {
      updated.icon = nextDefaults.icon;
    } else {
      updated[field] = nextDefaults[field];
    }
  }

  return updated;
}

export const conf: ComponentConfig<EmptyStateProps> = {
  label: "Estado Vazio",
  fields: {
    preset: {
      type: "select",
      label: "Cenário de exemplo",
      options: [
        { label: "Ausência de registros", value: "no-records" },
        { label: "Sem resultados de busca", value: "no-results" },
        { label: "Dados indisponíveis", value: "unavailable" },
        { label: "Personalizado", value: "custom" },
      ],
    },
    variant: {
      type: "radio",
      label: "Composição",
      options: [
        { label: "Centralizada", value: "centered" },
        { label: "Compacta", value: "compact" },
      ],
    },
    icon,
    badgeLabel: {
      type: "text",
      label: "Etiqueta (opcional)",
    },
    title: {
      type: "text",
      label: "Título",
      contentEditable: true,
    },
    description: {
      type: "textarea",
      label: "Descrição",
      contentEditable: true,
    },
    primaryActionLabel: {
      type: "text",
      label: "Ação principal (opcional)",
    },
    primaryActionUrl: {
      type: "text",
      label: "URL da ação principal (opcional)",
    },
    primaryActionTone: {
      type: "select",
      label: "Tom do botão principal",
      options: [
        { label: "Primário", value: "primary" },
        { label: "Secundário", value: "secondary" },
        { label: "Destaque", value: "accent" },
        { label: "Neutro", value: "neutral" },
        { label: "Destrutivo", value: "destructive" },
      ],
    },
    secondaryActionLabel: {
      type: "text",
      label: "Ação secundária (opcional)",
    },
    secondaryActionUrl: {
      type: "text",
      label: "URL da ação secundária (opcional)",
    },
    padding,
  },
  defaultProps: {
    preset: "no-records",
    variant: "centered",
    icon: EMPTY_STATE_PRESETS["no-records"].icon,
    badgeLabel: EMPTY_STATE_PRESETS["no-records"].badgeLabel,
    title: EMPTY_STATE_PRESETS["no-records"].title,
    description: EMPTY_STATE_PRESETS["no-records"].description,
    primaryActionLabel: EMPTY_STATE_PRESETS["no-records"].primaryActionLabel,
    primaryActionUrl: "",
    primaryActionTone: "primary",
    secondaryActionLabel: EMPTY_STATE_PRESETS["no-records"].secondaryActionLabel,
    secondaryActionUrl: "",
    padding: paddingDefaults,
  },
  resolveData: (data, { changed, lastData, trigger }) => ({
    props: resolveEmptyStatePresetProps(
      data.props,
      lastData?.props ?? null,
      changed,
      trigger
    ),
  }),
  render: EmptyState,
};

export default conf;
