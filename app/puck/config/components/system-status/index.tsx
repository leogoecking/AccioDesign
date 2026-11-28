import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import {
  SystemStatus,
  type SystemServiceItem,
  type SystemStatusViewProps,
} from "./system-status";

export type SystemStatusProps = SystemStatusViewProps;

export const conf: ComponentConfig<SystemStatusProps> = {
  label: "Status de Serviços",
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
    lastUpdated: {
      type: "text",
      label: "Texto de última atualização",
    },
    variant: {
      type: "radio",
      label: "Composição",
      options: [
        { label: "Convencional", value: "default" },
        { label: "Compacta", value: "compact" },
      ],
    },
    showLatency: booleanRadio("Exibir latência (ms)"),
    showLastUpdated: booleanRadio("Exibir horário de atualização"),
    services: {
      type: "array",
      label: "Serviços e integrações",
      max: 12,
      getItemSummary: (item: SystemServiceItem, index = 0) =>
        item?.name || `Serviço ${index + 1}`,
      arrayFields: {
        name: { type: "text", label: "Nome do serviço" },
        status: {
          type: "select",
          label: "Estado",
          options: [
            { label: "Operacional", value: "operational" },
            { label: "Degradado", value: "degraded" },
            { label: "Indisponível", value: "outage" },
            { label: "Manutenção", value: "maintenance" },
          ],
        },
        latencyMs: { type: "number", label: "Latência (ms)", min: 0 },
        updatedAt: { type: "text", label: "Atualização" },
        incidentDescription: {
          type: "textarea",
          label: "Descrição de incidente (opcional)",
        },
      },
      defaultItemProps: {
        name: "Novo serviço integrado",
        status: "operational",
        latencyMs: 95,
        updatedAt: "Agora",
        incidentDescription: "",
      },
    },
    emptyMessage: {
      type: "text",
      label: "Mensagem quando vazio",
    },
    padding,
  },
  defaultProps: {
    title: "Disponibilidade de Integrações",
    description:
      "Visão consolidada de disponibilidade declarada dos serviços críticos da operação.",
    lastUpdated: "Atualizado há 2 min",
    variant: "default",
    showLatency: true,
    showLastUpdated: true,
    services: [
      {
        id: "api-pagamentos",
        name: "Gateway de Pagamentos",
        status: "operational",
        latencyMs: 84,
        updatedAt: "16:58",
        incidentDescription: "",
      },
      {
        id: "emissor-nf",
        name: "Emissor Fiscal Estadual (SEFAZ)",
        status: "degraded",
        latencyMs: 640,
        updatedAt: "16:55",
        incidentDescription:
          "Tempo de resposta acima do normal; fila de contingência mantendo emissões.",
      },
      {
        id: "webhooks-erp",
        name: "Webhooks ERP Corporativo",
        status: "maintenance",
        latencyMs: 120,
        updatedAt: "16:40",
        incidentDescription: "Reindexação programada sem impacto em entregas críticas.",
      },
      {
        id: "portal-clientes",
        name: "Portal de Autoatendimento",
        status: "operational",
        latencyMs: 52,
        updatedAt: "16:59",
        incidentDescription: "",
      },
    ],
    emptyMessage: "Nenhum serviço monitorado configurado.",
    padding: paddingDefaults,
  },
  render: SystemStatus,
};

export default conf;
