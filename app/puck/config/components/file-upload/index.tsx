import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import {
  FileUpload,
  type FileUploadViewProps,
  type UploadedFileItem,
} from "./file-upload";

export type FileUploadProps = FileUploadViewProps;

export const conf: ComponentConfig<FileUploadProps> = {
  label: "Upload de Arquivos",
  fields: {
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
    badgeLabel: {
      type: "text",
      label: "Etiqueta (opcional)",
    },
    dropzoneTitle: {
      type: "text",
      label: "Texto principal da área de envio",
    },
    dropzoneHint: {
      type: "text",
      label: "Texto de orientação (opcional)",
    },
    accept: {
      type: "text",
      label: "Extensões ou MIME aceitos",
    },
    maxSizeMb: {
      type: "number",
      label: "Tamanho máximo por arquivo (MB)",
      min: 1,
    },
    maxFiles: {
      type: "number",
      label: "Quantidade máxima de arquivos",
      min: 1,
    },
    multiple: booleanRadio("Permitir múltiplos arquivos"),
    disabled: booleanRadio("Upload desabilitado"),
    status: {
      type: "select",
      label: "Estado de transferência (externo)",
      options: [
        { label: "Aguardando seleção/envio", value: "idle" },
        { label: "Em transferência", value: "uploading" },
        { label: "Concluído (externo)", value: "success" },
        { label: "Erro (externo)", value: "error" },
      ],
    },
    progress: {
      type: "number",
      label: "Progresso externo (%)",
      min: 0,
      max: 100,
    },
    statusMessage: {
      type: "text",
      label: "Mensagem de estado (opcional)",
    },
    defaultFiles: {
      type: "array",
      label: "Arquivos demonstrativos (opcional)",
      max: 8,
      getItemSummary: (item: UploadedFileItem, index = 0) =>
        item?.name || `Arquivo ${index + 1}`,
      arrayFields: {
        id: { type: "text", label: "Identificador" },
        name: { type: "text", label: "Nome do arquivo" },
        sizeBytes: { type: "number", label: "Tamanho (bytes)", min: 0 },
      },
      defaultItemProps: {
        id: "anexo-novo",
        name: "documento-operacional.pdf",
        sizeBytes: 245760,
      },
    },
    emptyMessage: {
      type: "text",
      label: "Mensagem quando vazio",
    },
    padding,
  },
  defaultProps: {
    title: "Anexar Comprovantes e Documentos",
    description:
      "Selecione documentos digitais para conferência fiscal ou abertura de solicitação.",
    badgeLabel: "Anexos",
    dropzoneTitle: "Arraste os arquivos aqui ou clique para selecionar",
    dropzoneHint: "",
    accept: ".pdf,.png,.jpg,.jpeg,.csv,.xlsx",
    maxSizeMb: 10,
    maxFiles: 5,
    multiple: true,
    disabled: false,
    status: "idle",
    progress: 45,
    statusMessage: "",
    defaultFiles: [
      {
        id: "demo-contrato",
        name: "aditivo-contrato-horizonte.pdf",
        sizeBytes: 428640,
      },
    ],
    emptyMessage: "Nenhum arquivo selecionado até o momento.",
    padding: paddingDefaults,
  },
  render: FileUpload,
};

export default conf;
