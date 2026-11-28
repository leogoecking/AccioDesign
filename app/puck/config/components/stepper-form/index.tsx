import type { ComponentConfig, Slot } from "@puckeditor/core";
import {
  booleanRadio,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import {
  StepperForm,
  type StepperFormStep,
  type StepperFormViewProps,
} from "./stepper-form";

export type StepperFormProps = Omit<StepperFormViewProps, "steps"> & {
  steps: Array<
    Omit<StepperFormStep, "content"> & {
      content: Slot;
    }
  >;
};

export const conf: ComponentConfig<StepperFormProps> = {
  label: "Formulário em Etapas",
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
      label: "Etiqueta fixa (opcional)",
    },
    allowStepClick: booleanRadio("Permitir clique direto nas etapas"),
    previousLabel: {
      type: "text",
      label: "Texto do botão voltar",
    },
    nextLabel: {
      type: "text",
      label: "Texto do botão avançar",
    },
    completeLabel: {
      type: "text",
      label: "Texto do botão concluir",
    },
    steps: {
      type: "array",
      label: "Etapas",
      min: 1,
      max: 6,
      getItemSummary: (item, index = 0) =>
        item?.title || `Etapa ${index + 1}`,
      arrayFields: {
        id: { type: "text", label: "Identificador único" },
        title: { type: "text", label: "Título da etapa" },
        description: { type: "text", label: "Subtítulo (opcional)" },
        content: {
          type: "slot",
          label: "Conteúdo da etapa",
        },
      },
      defaultItemProps: (index) => ({
        id: `etapa-${index + 1}`,
        title: `Etapa ${index + 1}`,
        description: "Descrição da etapa",
        content: [],
      }),
    },
    emptyMessage: {
      type: "text",
      label: "Mensagem quando vazio",
    },
    padding,
  },
  defaultProps: {
    title: "Cadastro e Implantação Guiada",
    description:
      "Divida fluxos longos em etapas claras mantendo os dados preenchidos entre transições.",
    badgeLabel: "",
    allowStepClick: true,
    previousLabel: "Etapa anterior",
    nextLabel: "Próxima etapa",
    completeLabel: "Concluir fluxo",
    steps: [
      {
        id: "dados-basicos",
        title: "Dados cadastrais",
        description: "Identificação da organização",
        content: [],
      },
      {
        id: "preferencias",
        title: "Preferências iniciais",
        description: "Regras operacionais e alertas",
        content: [],
      },
      {
        id: "anexos-revisao",
        title: "Documentos e revisão",
        description: "Conferência antes do envio",
        content: [],
      },
    ],
    emptyMessage: "Nenhuma etapa configurada neste fluxo.",
    padding: paddingDefaults,
  },
  render: StepperForm,
};

export default conf;
