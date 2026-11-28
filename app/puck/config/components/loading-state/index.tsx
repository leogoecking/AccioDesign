import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import { LoadingState, type LoadingStateViewProps } from "./loading-state";

export type LoadingStateProps = Omit<LoadingStateViewProps, "children">;

export const conf: ComponentConfig<LoadingStateProps> = {
  label: "Estado de Carregamento",
  fields: {
    loading: booleanRadio("Estado ativo (carregando)"),
    mode: {
      type: "select",
      label: "Tipo de exibição",
      options: [
        { label: "Spinner circular", value: "spinner" },
        { label: "Spinner de barras", value: "bars" },
        { label: "Skeleton de cards", value: "cards" },
        { label: "Skeleton de tabela", value: "table" },
        { label: "Skeleton de lista", value: "list" },
      ],
    },
    size: {
      type: "radio",
      label: "Tamanho do spinner",
      options: [
        { label: "Pequeno", value: "sm" },
        { label: "Médio", value: "md" },
        { label: "Grande", value: "lg" },
      ],
    },
    title: {
      type: "text",
      label: "Título (opcional)",
      contentEditable: true,
    },
    message: {
      type: "textarea",
      label: "Mensagem",
      contentEditable: true,
    },
    itemCount: {
      type: "number",
      label: "Quantidade de itens/linhas",
      min: 1,
      max: 8,
    },
    columns: {
      type: "number",
      label: "Colunas (skeleton de tabela)",
      min: 2,
      max: 6,
    },
    padding,
  },
  defaultProps: {
    loading: true,
    mode: "bars",
    size: "md",
    title: "Sincronizando dados operacionais",
    message:
      "Aguarde enquanto os registros são consultados na integração de destino.",
    itemCount: 3,
    columns: 4,
    padding: paddingDefaults,
  },
  render: LoadingState,
};

export default conf;
