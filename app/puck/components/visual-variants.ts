export interface VisualVariantDefinition<TId extends string = string> {
  readonly id: TId;
  readonly label: string;
  readonly description: string;
}

export const VISUAL_VARIANT_REGISTRY = {
  DashboardCard: [
    {
      id: "original",
      label: "Original",
      description:
        "Card estruturado com cabeçalho, ícone em destaque suave, corpo e rodapé convencional.",
    },
    {
      id: "minimal",
      label: "Minimalista",
      description:
        "Superfície plana sem sombra, borda sutil e espaçamento aberto com foco no conteúdo.",
    },
    {
      id: "refined",
      label: "Sofisticado",
      description:
        "Cabeçalho em faixa superior, ícone contornado, divisores delicados e rodapé integrado.",
    },
    {
      id: "featured",
      label: "Destaque",
      description:
        "Superfície tonalizada com a cor primária do tema, ícone sólido e hierarquia de foco.",
    },
  ],
  KpiCard: [
    {
      id: "original",
      label: "Original",
      description:
        "Card compacto com título superior, badge e ícone à direita e valor com variação abaixo.",
    },
    {
      id: "minimal",
      label: "Minimalista",
      description:
        "Layout limpo sem caixa de ícone, com valor amplo direto e variação integrada à linha.",
    },
    {
      id: "executive",
      label: "Executivo",
      description:
        "Hierarquia corporativa com faixa inferior separada para variação e texto auxiliar.",
    },
    {
      id: "featured",
      label: "Destaque",
      description:
        "Superfície preenchida com o tom primário do tema e contraste invertido para a métrica.",
    },
  ],
  Stats: [
    {
      id: "original",
      label: "Original",
      description:
        "Grade de cards independentes com seta direcional acima do valor principal.",
    },
    {
      id: "segmented",
      label: "Segmentado",
      description:
        "Faixa unificada em contêiner único com divisores internos limpos entre indicadores.",
    },
    {
      id: "editorial",
      label: "Editorial",
      description:
        "Indicadores abertos sob filete tipográfico superior com números amplos e pílula de variação.",
    },
    {
      id: "compact",
      label: "Compacto",
      description:
        "Linhas densas com rótulo à esquerda e valor com variação alinhados à direita.",
    },
  ],
  CardGrid: [
    {
      id: "original",
      label: "Original",
      description:
        "Grade de cards padrão com ícone em bloco suave acima do título e botão no rodapé.",
    },
    {
      id: "outlined",
      label: "Contornado",
      description:
        "Cards sem sombra com borda nítida, cabeçalho horizontal e rodapé separado por divisor.",
    },
    {
      id: "elevated",
      label: "Elevado",
      description:
        "Superfícies com profundidade suave, destaque superior e ícones com presença tonal.",
    },
    {
      id: "minimal",
      label: "Minimalista",
      description:
        "Itens leves sem caixa fechada, organizados por linha divisória superior em grade limpa.",
    },
  ],
  UserSummaryCard: [
    {
      id: "original",
      label: "Original",
      description:
        "Lista vertical em card com separadores entre membros, avatar à esquerda e status à direita.",
    },
    {
      id: "horizontal",
      label: "Horizontal",
      description:
        "Membros distribuídos em grade horizontal responsiva de cartões internos compactos.",
    },
    {
      id: "profile",
      label: "Perfil",
      description:
        "Destaque expandido para o primeiro responsável no topo e lista concisa para os demais.",
    },
    {
      id: "refined",
      label: "Sofisticado",
      description:
        "Cabeçalho em faixa tonal, linhas confortáveis com avatar contornado e rodapé integrado.",
    },
  ],
} as const satisfies Record<string, readonly VisualVariantDefinition[]>;

export type VariantSupportedComponent = keyof typeof VISUAL_VARIANT_REGISTRY;

export type ComponentVisualVariant<T extends VariantSupportedComponent> =
  (typeof VISUAL_VARIANT_REGISTRY)[T][number]["id"];

export type DashboardCardVisualVariant = ComponentVisualVariant<"DashboardCard">;
export type KpiCardVisualVariant = ComponentVisualVariant<"KpiCard">;
export type StatsVisualVariant = ComponentVisualVariant<"Stats">;
export type CardGridVisualVariant = ComponentVisualVariant<"CardGrid">;
export type UserSummaryCardVisualVariant =
  ComponentVisualVariant<"UserSummaryCard">;

export function supportsVisualVariants(
  componentType: string
): componentType is VariantSupportedComponent {
  return Object.hasOwn(VISUAL_VARIANT_REGISTRY, componentType);
}

export function getVisualVariantOptions<T extends VariantSupportedComponent>(
  component: T
): (typeof VISUAL_VARIANT_REGISTRY)[T] {
  return VISUAL_VARIANT_REGISTRY[component];
}

export function resolveVisualVariant<T extends VariantSupportedComponent>(
  component: T,
  value: unknown
): ComponentVisualVariant<T> {
  if (typeof value === "string") {
    const options = VISUAL_VARIANT_REGISTRY[
      component
    ] as readonly VisualVariantDefinition[];
    if (options.some((option) => option.id === value)) {
      return value as ComponentVisualVariant<T>;
    }
  }
  return "original" as ComponentVisualVariant<T>;
}

export function getVisualVariantDefinition<
  T extends VariantSupportedComponent,
>(
  component: T,
  value: unknown
): VisualVariantDefinition<ComponentVisualVariant<T>> {
  const resolvedId = resolveVisualVariant(component, value);
  const options = VISUAL_VARIANT_REGISTRY[
    component
  ] as readonly VisualVariantDefinition<ComponentVisualVariant<T>>[];
  return options.find((option) => option.id === resolvedId) ?? options[0];
}
