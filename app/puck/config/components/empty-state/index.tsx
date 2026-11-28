import type { ComponentConfig } from "@puckeditor/core";
import { icon, padding, paddingDefaults } from "~/puck/config/fields";
import { EmptyState, type EmptyStateViewProps } from "./empty-state";

export type EmptyStateProps = EmptyStateViewProps;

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
    icon: "inbox",
    badgeLabel: "Sem registros",
    title: "Nenhuma fatura encontrada neste filtro",
    description:
      "Ajuste o período selecionado ou crie um novo lançamento manual para esta competência.",
    primaryActionLabel: "Novo lançamento",
    primaryActionUrl: "",
    primaryActionTone: "primary",
    secondaryActionLabel: "Limpar filtros",
    secondaryActionUrl: "",
    padding: paddingDefaults,
  },
  render: EmptyState,
};

export default conf;
