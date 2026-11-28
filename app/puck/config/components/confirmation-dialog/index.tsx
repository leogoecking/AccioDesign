import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  icon,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import {
  ConfirmationDialog,
  type ConfirmationDialogViewProps,
} from "./confirmation-dialog";

export type ConfirmationDialogProps = ConfirmationDialogViewProps;

export const conf: ComponentConfig<ConfirmationDialogProps> = {
  label: "Diálogo de Confirmação",
  fields: {
    variant: {
      type: "radio",
      label: "Natureza da ação",
      options: [
        { label: "Destrutiva", value: "destructive" },
        { label: "Neutra", value: "neutral" },
      ],
    },
    triggerLabel: {
      type: "text",
      label: "Texto do botão disparador",
    },
    triggerTone: {
      type: "select",
      label: "Tom do botão disparador",
      options: [
        { label: "Destrutivo", value: "destructive" },
        { label: "Primário", value: "primary" },
        { label: "Secundário", value: "secondary" },
        { label: "Destaque", value: "accent" },
        { label: "Neutro", value: "neutral" },
      ],
    },
    icon,
    title: {
      type: "text",
      label: "Título do diálogo",
      contentEditable: true,
    },
    description: {
      type: "textarea",
      label: "Descrição / consequência",
      contentEditable: true,
    },
    confirmLabel: {
      type: "text",
      label: "Texto de confirmação",
    },
    cancelLabel: {
      type: "text",
      label: "Texto de cancelamento",
    },
    previewInEditor: booleanRadio("Exibir prévia expandida no editor"),
    disabled: booleanRadio("Botão disparador desabilitado"),
    padding,
  },
  defaultProps: {
    variant: "destructive",
    triggerLabel: "Revogar chave de API",
    triggerTone: "destructive",
    icon: "none",
    title: "Confirmar revogação da credencial?",
    description:
      "Integrações ativas que utilizam esta chave deixarão de autenticar até que um novo segredo seja configurado.",
    confirmLabel: "Revogar credencial",
    cancelLabel: "Manter chave",
    previewInEditor: true,
    disabled: false,
    padding: paddingDefaults,
  },
  render: ConfirmationDialog,
};

export default conf;
