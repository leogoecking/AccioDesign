import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  icon,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import { AlertBanner, type AlertBannerViewProps } from "./alert-banner";

export type AlertBannerProps = AlertBannerViewProps;

export const conf: ComponentConfig<AlertBannerProps> = {
  label: "Banner de Alerta",
  fields: {
    status: {
      type: "select",
      label: "Estado do alerta",
      options: [
        { label: "Informativo", value: "info" },
        { label: "Sucesso", value: "success" },
        { label: "Aviso", value: "warning" },
        { label: "Erro", value: "error" },
      ],
    },
    variant: {
      type: "radio",
      label: "Composição",
      options: [
        { label: "Convencional", value: "default" },
        { label: "Compacta", value: "compact" },
      ],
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
    icon,
    actionLabel: {
      type: "text",
      label: "Ação principal (opcional)",
    },
    actionUrl: {
      type: "text",
      label: "URL da ação principal (opcional)",
    },
    actionTone: {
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
    dismissible: booleanRadio("Permitir dispensar"),
    padding,
  },
  defaultProps: {
    status: "warning",
    variant: "default",
    title: "Janela de manutenção programada para sábado",
    description:
      "A conciliação em lote ficará pausada das 02h às 03h (horário de Brasília) sem perda de fila.",
    icon: "none",
    actionLabel: "Ver cronograma",
    actionUrl: "",
    actionTone: "primary",
    secondaryActionLabel: "Detalhes técnicos",
    secondaryActionUrl: "",
    dismissible: true,
    padding: paddingDefaults,
  },
  render: (props) => <AlertBanner {...props} />,
};

export default conf;
