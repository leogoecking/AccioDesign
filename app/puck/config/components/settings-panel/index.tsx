import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import {
  SettingsPanel,
  type SettingsOptionItem,
  type SettingsPanelViewProps,
  type SettingsSection,
} from "./settings-panel";

export type SettingsPanelProps = SettingsPanelViewProps;

export const conf: ComponentConfig<SettingsPanelProps> = {
  label: "Painel de Configurações",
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
    sections: {
      type: "array",
      label: "Seções",
      max: 6,
      getItemSummary: (section: SettingsSection, index = 0) =>
        section?.title || `Seção ${index + 1}`,
      arrayFields: {
        id: { type: "text", label: "Identificador" },
        title: { type: "text", label: "Título da seção" },
        description: { type: "text", label: "Descrição da seção" },
        items: {
          type: "array",
          label: "Opções",
          max: 10,
          getItemSummary: (item: SettingsOptionItem, index = 0) =>
            item?.label || `Opção ${index + 1}`,
          arrayFields: {
            id: { type: "text", label: "Identificador (chave)" },
            label: { type: "text", label: "Rótulo" },
            description: { type: "text", label: "Descrição" },
            controlType: {
              type: "select",
              label: "Controle",
              options: [
                { label: "Switch", value: "switch" },
                { label: "Checkbox", value: "checkbox" },
                { label: "Seleção (select)", value: "select" },
              ],
            },
            checked: booleanRadio("Ativo inicialmente (switch/checkbox)"),
            value: { type: "text", label: "Valor inicial (select)" },
            options: {
              type: "text",
              label: "Opções do select (Rótulo|valor, ...)",
            },
            disabled: booleanRadio("Desabilitado"),
          },
          defaultItemProps: {
            id: "nova-opcao",
            label: "Nova preferência operacional",
            description: "Descrição resumida do comportamento da opção.",
            controlType: "switch",
            checked: true,
            value: "",
            options: "",
            disabled: false,
          },
        },
      },
      defaultItemProps: {
        id: "nova-secao",
        title: "Nova seção",
        description: "Opções agrupadas por contexto.",
        items: [
          {
            id: "opcao-padrao",
            label: "Habilitar recurso",
            description: "Ativa a funcionalidade para a equipe.",
            controlType: "switch",
            checked: false,
            disabled: false,
          },
        ],
      },
    },
    showSaveAction: booleanRadio("Exibir botão salvar"),
    saveButtonLabel: {
      type: "text",
      label: "Rótulo do botão salvar",
    },
    emptyMessage: {
      type: "text",
      label: "Mensagem quando vazio",
    },
    padding,
  },
  defaultProps: {
    title: "Preferências do Workspace",
    description:
      "Configure notificações, segurança e comportamento padrão da conta.",
    badgeLabel: "Conta ativa",
    sections: [
      {
        id: "notificacoes",
        title: "Alertas e notificações",
        description: "Escolha como os eventos críticos são sinalizados.",
        items: [
          {
            id: "alertas-sla",
            label: "Alertas imediatos de SLA em risco",
            description: "Notificar supervisores quando restarem menos de 15 min.",
            controlType: "switch",
            checked: true,
            disabled: false,
          },
          {
            id: "resumo-diario",
            label: "Incluir resumo financeiro por e-mail",
            description: "Envia consolidado diário às 18h para a diretoria.",
            controlType: "checkbox",
            checked: false,
            disabled: false,
          },
          {
            id: "frequencia-digesto",
            label: "Frequência dos relatórios",
            description: "Intervalo padrão de envio dos relatórios automáticos.",
            controlType: "select",
            value: "diario",
            options: "Imediato|imediato, Diário|diario, Semanal|semanal",
            disabled: false,
          },
        ],
      },
      {
        id: "seguranca",
        title: "Segurança e auditoria",
        description: "Políticas de acesso e conformidade.",
        items: [
          {
            id: "trilha-auditoria",
            label: "Registro imutável de auditoria",
            description: "Obrigatório pela política corporativa da organização.",
            controlType: "switch",
            checked: true,
            disabled: true,
          },
        ],
      },
    ],
    showSaveAction: true,
    saveButtonLabel: "Salvar preferências",
    emptyMessage: "Nenhuma seção de configurações disponível.",
    padding: paddingDefaults,
  },
  render: SettingsPanel,
};

export default conf;
