import type { ComponentConfig } from "@puckeditor/core";
import {
  booleanRadio,
  padding,
  paddingDefaults,
} from "~/puck/config/fields";
import {
  AuthForm,
  type AuthFormField,
  type AuthFormViewProps,
} from "./auth-form";

export type AuthFormProps = AuthFormViewProps;

export const conf: ComponentConfig<AuthFormProps> = {
  label: "Formulário de Acesso",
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
    mode: {
      type: "radio",
      label: "Modalidade inicial",
      options: [
        { label: "Login", value: "login" },
        { label: "Cadastro", value: "register" },
        { label: "Recuperação", value: "recovery" },
      ],
    },
    allowModeSwitch: booleanRadio("Permitir alternar modalidades"),
    variant: {
      type: "radio",
      label: "Composição",
      options: [
        { label: "Convencional", value: "default" },
        { label: "Compacta", value: "compact" },
      ],
    },
    fields: {
      type: "array",
      label: "Campos",
      max: 8,
      getItemSummary: (item: AuthFormField, index = 0) =>
        item?.label || `Campo ${index + 1}`,
      arrayFields: {
        label: { type: "text", label: "Rótulo" },
        name: { type: "text", label: "Identificador (name)" },
        type: {
          type: "select",
          label: "Tipo",
          options: [
            { label: "Texto", value: "text" },
            { label: "E-mail", value: "email" },
            { label: "Senha", value: "password" },
          ],
        },
        placeholder: { type: "text", label: "Placeholder (opcional)" },
        helperText: { type: "text", label: "Ajuda (opcional)" },
        required: booleanRadio("Obrigatório"),
        disabled: booleanRadio("Desabilitado"),
        appliesTo: {
          type: "select",
          label: "Exibir na modalidade",
          options: [
            { label: "Todas", value: "all" },
            { label: "Login e cadastro", value: "auth" },
            { label: "Somente login", value: "login" },
            { label: "Somente cadastro", value: "register" },
            { label: "Somente recuperação", value: "recovery" },
          ],
        },
      },
      defaultItemProps: {
        label: "Campo adicional",
        name: "campo_adicional",
        type: "text",
        placeholder: "",
        helperText: "",
        required: false,
        disabled: false,
        appliesTo: "all",
      },
    },
    showRememberMe: booleanRadio("Exibir checkbox lembrar acesso"),
    rememberMeLabel: {
      type: "text",
      label: "Texto de lembrar acesso",
    },
    primaryButtonLabel: {
      type: "text",
      label: "Rótulo do botão principal",
    },
    primaryButtonTone: {
      type: "select",
      label: "Estilo do botão principal",
      options: [
        { label: "Primário", value: "primary" },
        { label: "Secundário", value: "secondary" },
        { label: "Destaque", value: "accent" },
        { label: "Neutro", value: "neutral" },
        { label: "Destrutivo", value: "destructive" },
      ],
    },
    secondaryButtonLabel: {
      type: "text",
      label: "Rótulo do botão secundário",
    },
    secondaryButtonUrl: {
      type: "text",
      label: "URL secundária (opcional)",
    },
    disabled: booleanRadio("Formulário desabilitado"),
    errorMessage: {
      type: "text",
      label: "Mensagem de erro (opcional)",
    },
    emptyMessage: {
      type: "text",
      label: "Mensagem quando sem campos",
    },
    padding,
  },
  defaultProps: {
    mode: "login",
    allowModeSwitch: true,
    variant: "default",
    title: "Acesso ao Painel Administrativo",
    description:
      "Entre com suas credenciais corporativas ou alterne a modalidade de acesso.",
    badgeLabel: "Ambiente seguro",
    fields: [
      {
        label: "Nome completo",
        name: "fullName",
        type: "text",
        placeholder: "Ex.: Beatriz Almeida",
        required: true,
        disabled: false,
        appliesTo: "register",
      },
      {
        label: "E-mail corporativo",
        name: "email",
        type: "email",
        placeholder: "beatriz@empresa.com.br",
        required: true,
        disabled: false,
        appliesTo: "all",
      },
      {
        label: "Senha de acesso",
        name: "password",
        type: "password",
        helperText: "Use ao menos 8 caracteres no sistema de destino.",
        required: true,
        disabled: false,
        appliesTo: "auth",
      },
    ],
    showRememberMe: true,
    rememberMeLabel: "Manter sessão conectada neste dispositivo",
    primaryButtonLabel: "Entrar no painel",
    primaryButtonTone: "primary",
    secondaryButtonLabel: "Esqueci minha senha",
    secondaryButtonUrl: "",
    disabled: false,
    errorMessage: "",
    emptyMessage: "Nenhum campo configurado para esta modalidade.",
    padding: paddingDefaults,
  },
  render: AuthForm,
};

export default conf;
