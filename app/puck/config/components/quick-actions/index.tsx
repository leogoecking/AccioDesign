import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  icon,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import {
  QuickActions,
  type QuickActionItem,
  type QuickActionsViewProps,
} from "./quick-actions";

export type QuickActionsProps = QuickActionsViewProps;

export const conf: ComponentConfig<QuickActionsProps> = {
  label: "Ações Rápidas",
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
    layout: {
      type: "radio",
      label: "Organização",
      options: [
        { label: "Grid responsivo", value: "grid" },
        { label: "Lista compacta", value: "list" },
      ],
    },
    columns: {
      type: "radio",
      label: "Colunas no grid",
      options: [
        { label: "2 colunas", value: "2" },
        { label: "3 colunas", value: "3" },
      ],
    },
    buttonStyle: {
      type: "radio",
      label: "Estilo dos botões",
      options: [
        { label: "Sofisticado (Rich)", value: "rich" },
        { label: "Padrão", value: "default" },
      ],
    },
    actions: {
      type: "array",
      label: "Atalhos",
      max: 9,
      getItemSummary: (item: QuickActionItem, index = 0) =>
        item?.title || `Atalho ${index + 1}`,
      arrayFields: {
        title: { type: "text", label: "Título" },
        description: { type: "text", label: "Descrição" },
        actionLabel: { type: "text", label: "Rótulo do botão" },
        url: { type: "text", label: "URL (opcional)" },
        icon,
        tone: {
          type: "select",
          label: "Tom (botão sofisticado)",
          options: [
            { label: "Primário", value: "primary" },
            { label: "Secundário", value: "secondary" },
            { label: "Destaque", value: "accent" },
            { label: "Neutro", value: "neutral" },
            { label: "Destrutivo", value: "destructive" },
          ],
        },
        variant: {
          type: "select",
          label: "Variante (botão padrão)",
          options: [
            { label: "Contorno", value: "outline" },
            { label: "Primário", value: "default" },
            { label: "Secundário", value: "secondary" },
            { label: "Fantasma", value: "ghost" },
            { label: "Destrutivo", value: "destructive" },
          ],
        },
        badge: { type: "text", label: "Etiqueta (opcional)" },
        disabled: booleanRadio("Desabilitado"),
      },
      defaultItemProps: {
        title: "Novo atalho operacional",
        description: "Descrição breve do processo acionado.",
        actionLabel: "Executar",
        url: "",
        icon: "plus",
        tone: "primary",
        variant: "outline",
        badge: "",
        disabled: false,
      },
    },
    emptyMessage: {
      type: "text",
      label: "Mensagem quando vazio",
    },
    padding,
  },
  defaultProps: {
    title: "Ações Rápidas Operacionais",
    description:
      "Atalhos frequentes para abertura de chamados, conciliação e manutenção.",
    badgeLabel: "Atalhos",
    layout: "grid",
    columns: "2",
    buttonStyle: "rich",
    actions: [
      {
        id: "novo-pedido",
        title: "Emitir ordem de serviço",
        description: "Abre o fluxo padrão de abertura para atendimento N2.",
        actionLabel: "Nova ordem",
        url: "",
        icon: "plus",
        tone: "primary",
        variant: "default",
        badge: "Frequente",
        disabled: false,
      },
      {
        id: "exportar-lote",
        title: "Exportar remessa contábil",
        description: "Gera planilha validada do período fiscal corrente.",
        actionLabel: "Gerar remessa",
        url: "#remessa",
        icon: "download",
        tone: "secondary",
        variant: "outline",
        badge: "",
        disabled: false,
      },
      {
        id: "auditoria-permissoes",
        title: "Revisar permissões críticas",
        description: "Disponível apenas para perfis com autorização de segurança.",
        actionLabel: "Auditar acessos",
        url: "",
        icon: "shield",
        tone: "neutral",
        variant: "outline",
        badge: "Restrito",
        disabled: true,
      },
      {
        id: "integrar-erp",
        title: "Sincronizar catálogo ERP",
        description: "Dispara leitura sob demanda dos centros de custo.",
        actionLabel: "Sincronizar",
        url: "",
        icon: "zap",
        tone: "accent",
        variant: "secondary",
        badge: "",
        disabled: false,
      },
    ],
    emptyMessage: "Nenhum atalho operacional configurado.",
    padding: paddingDefaults,
  },
  render: QuickActions,
};

export default conf;
