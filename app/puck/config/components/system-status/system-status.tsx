import { Fragment } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ServerCrash,
  Wrench,
} from "lucide-react";
import { cn } from "cn";
import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";

export type ServiceHealthStatus =
  | "operational"
  | "degraded"
  | "outage"
  | "maintenance";

export type OverallHealthStatus = ServiceHealthStatus | "unknown";

export interface SystemServiceItem {
  id?: string;
  name: string;
  status: ServiceHealthStatus | "unknown";
  latencyMs?: number;
  incidentDescription?: string;
  updatedAt?: string;
}

const VALID_SERVICE_STATUSES = new Set<string>([
  "operational",
  "degraded",
  "outage",
  "maintenance",
]);

export function normalizeServiceHealthStatus(
  status: unknown
): OverallHealthStatus {
  if (typeof status === "string" && VALID_SERVICE_STATUSES.has(status)) {
    return status as ServiceHealthStatus;
  }
  return "unknown";
}

export interface SystemStatusViewProps {
  title: string;
  description?: string;
  lastUpdated?: string;
  variant: "default" | "compact";
  showLatency?: boolean;
  showLastUpdated?: boolean;
  services: SystemServiceItem[];
  emptyMessage?: string;
  padding?: CompoundContainerProps["padding"];
}

export interface OverallStatusSummary {
  status: OverallHealthStatus;
  label: string;
  summary: string;
}

const STATUS_META: Record<
  OverallHealthStatus,
  {
    label: string;
    badgeVariant: "secondary" | "outline" | "destructive";
    dotClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  operational: {
    label: "Operacional",
    badgeVariant: "secondary",
    dotClass: "bg-[var(--chart-2)]",
    Icon: CheckCircle2,
  },
  degraded: {
    label: "Degradado",
    badgeVariant: "outline",
    dotClass: "bg-[var(--chart-4)]",
    Icon: AlertTriangle,
  },
  outage: {
    label: "Indisponível",
    badgeVariant: "destructive",
    dotClass: "bg-destructive",
    Icon: ServerCrash,
  },
  maintenance: {
    label: "Manutenção",
    badgeVariant: "outline",
    dotClass: "bg-primary",
    Icon: Wrench,
  },
  unknown: {
    label: "Desconhecido",
    badgeVariant: "outline",
    dotClass: "bg-muted-foreground/60",
    Icon: HelpCircle,
  },
};

export function deriveOverallSystemStatus(
  services: SystemServiceItem[]
): OverallStatusSummary {
  const safeServices = Array.isArray(services)
    ? services.filter((item): item is SystemServiceItem =>
        Boolean(item && typeof item === "object")
      )
    : [];
  if (safeServices.length === 0) {
    return {
      status: "unknown",
      label: "Sem dados",
      summary: "Nenhum serviço informado para exibição.",
    };
  }

  let outageCount = 0;
  let degradedCount = 0;
  let maintenanceCount = 0;
  let unknownCount = 0;

  for (const service of safeServices) {
    const normalized = normalizeServiceHealthStatus(service.status);
    if (normalized === "outage") outageCount += 1;
    else if (normalized === "degraded") degradedCount += 1;
    else if (normalized === "maintenance") maintenanceCount += 1;
    else if (normalized === "unknown") unknownCount += 1;
  }

  if (outageCount > 0) {
    return {
      status: "outage",
      label: "Indisponível",
      summary: `${outageCount} serviço(s) com indisponibilidade informada.`,
    };
  }

  if (degradedCount > 0) {
    return {
      status: "degraded",
      label: "Degradado",
      summary: `${degradedCount} serviço(s) operando com degradação.`,
    };
  }

  if (maintenanceCount > 0) {
    return {
      status: "maintenance",
      label: "Manutenção",
      summary: `${maintenanceCount} serviço(s) em janela de manutenção.`,
    };
  }

  if (unknownCount > 0) {
    return {
      status: "unknown",
      label: "Desconhecido",
      summary: `${unknownCount} serviço(s) com estado desconhecido ou inválido.`,
    };
  }

  return {
    status: "operational",
    label: "Operacional",
    summary: `Todos os ${safeServices.length} serviços estão operacionais.`,
  };
}

export const SystemStatus = ({
  title,
  description,
  lastUpdated = "Atualizado há 2 min (dados declarados)",
  variant = "default",
  showLatency = true,
  showLastUpdated = true,
  services = [],
  emptyMessage = "Nenhum serviço monitorado configurado.",
  padding,
}: SystemStatusViewProps) => {
  const safeServices = Array.isArray(services)
    ? services.filter((item): item is SystemServiceItem =>
        Boolean(item && typeof item === "object")
      )
    : [];
  const overall = deriveOverallSystemStatus(safeServices);
  const isCompact = variant === "compact";

  const overallBadgeVariant =
    overall.status === "outage"
      ? "destructive"
      : overall.status === "operational"
        ? "secondary"
        : "outline";

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <Card size={isCompact ? "sm" : "default"} className="min-w-0">
          <CardHeader>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Activity
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <CardTitle className="truncate">{title}</CardTitle>
              </div>
              {description ? (
                <CardDescription>{description}</CardDescription>
              ) : null}
            </div>
            <CardAction>
              <Badge
                variant={overallBadgeVariant}
                data-slot="overall-status-badge"
                data-overall-status={overall.status}
              >
                Estado geral: {overall.label}
              </Badge>
            </CardAction>
          </CardHeader>

          <CardContent className="min-w-0 space-y-4">
            <div
              role="status"
              data-slot="system-overall-summary"
              className={cn(
                "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/25 px-3.5",
                isCompact ? "py-2 text-xs" : "py-2.5 text-xs"
              )}
            >
              <span className="font-medium text-foreground break-words">
                {overall.summary}
              </span>
              {showLastUpdated && lastUpdated ? (
                <span className="text-muted-foreground tabular-nums">
                  {lastUpdated}
                </span>
              ) : null}
            </div>

            {safeServices.length === 0 ? (
              <div
                role="status"
                className="flex min-h-28 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 py-5 text-center"
              >
                <p className="max-w-xs text-xs text-muted-foreground">
                  {emptyMessage}
                </p>
              </div>
            ) : (
              <ul
                aria-label={
                  typeof title === "string" && title.trim()
                    ? title
                    : "Lista de serviços"
                }
                className="overflow-hidden rounded-xl border border-border/80 bg-card"
              >
                {safeServices.map((service, index) => {
                  const normalizedStatus = normalizeServiceHealthStatus(
                    service.status
                  );
                  const meta = STATUS_META[normalizedStatus];
                  const StatusIcon = meta.Icon;
                  const key = service.id || `${index}-${service.name}`;

                  return (
                    <Fragment key={key}>
                      {index > 0 ? <Separator /> : null}
                      <li
                        data-slot="system-service-item"
                        data-service-status={normalizedStatus}
                        className={cn(
                          "flex min-w-0 flex-col gap-2",
                          isCompact ? "px-3 py-2.5" : "px-4 py-3"
                        )}
                      >
                        <div className="flex flex-col gap-2 @min-[520px]/section:flex-row @min-[520px]/section:items-center @min-[520px]/section:justify-between">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "size-2 shrink-0 rounded-full",
                                meta.dotClass
                              )}
                            />
                            <StatusIcon
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 text-sm font-medium text-foreground break-words">
                              {service.name}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {showLatency &&
                            typeof service.latencyMs === "number" &&
                            Number.isFinite(service.latencyMs) ? (
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {Math.max(0, Math.round(service.latencyMs))} ms
                              </span>
                            ) : null}
                            {showLastUpdated && service.updatedAt ? (
                              <span className="text-[11px] text-muted-foreground tabular-nums">
                                · {service.updatedAt}
                              </span>
                            ) : null}
                            <Badge
                              variant={meta.badgeVariant}
                              className="h-5 px-2 text-[11px]"
                            >
                              {meta.label}
                            </Badge>
                          </div>
                        </div>

                        {service.incidentDescription ? (
                          <p className="pl-6 text-xs text-muted-foreground break-words">
                            {service.incidentDescription}
                          </p>
                        ) : null}
                      </li>
                    </Fragment>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </ErrorBoundary>
    </CompoundContainer>
  );
};
