import type { ReactNode } from "react";
import { cn } from "cn";
import { BarsSpinner } from "~/components/ui/bars-spinner";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { Spinner } from "~/components/ui/spinner";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";

export type LoadingStateMode =
  | "spinner"
  | "bars"
  | "cards"
  | "table"
  | "list";

export interface LoadingStateViewProps {
  loading?: boolean;
  mode: LoadingStateMode;
  title?: string;
  message?: string;
  size?: "sm" | "md" | "lg";
  itemCount?: number;
  columns?: number;
  padding?: CompoundContainerProps["padding"];
  children?: ReactNode;
}

function clampInt(value: unknown, min: number, max: number, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export const LoadingState = ({
  loading = true,
  mode = "spinner",
  title,
  message = "Carregando informações do ambiente...",
  size = "md",
  itemCount = 3,
  columns = 4,
  padding,
  children,
}: LoadingStateViewProps) => {
  if (!loading) {
    if (children !== undefined && children !== null) {
      return <>{children}</>;
    }
    return (
      <CompoundContainer padding={padding}>
        <div
          role="status"
          data-slot="loading-completed-placeholder"
          className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-4 text-center text-xs text-muted-foreground"
        >
          Estado de carregamento inativo (<code>loading=false</code>); forneça{" "}
          <code>children</code> para exibir o conteúdo final.
        </div>
      </CompoundContainer>
    );
  }

  const safeCount = clampInt(itemCount, 1, 8, 3);
  const safeColumns = clampInt(columns, 2, 6, 4);
  const rows = Array.from({ length: safeCount }, (_, index) => index);
  const cols = Array.from({ length: safeColumns }, (_, index) => index);

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <div
          role="status"
          aria-busy="true"
          aria-live="polite"
          data-loading-mode={mode}
          className="w-full min-w-0"
        >
          {mode === "spinner" || mode === "bars" ? (
            <Card className="min-w-0">
              <CardContent className="flex min-h-36 flex-col items-center justify-center gap-3 py-8 text-center">
                {mode === "bars" ? (
                  <BarsSpinner size={size} tone="primary" decorative />
                ) : (
                  <Spinner size={size} tone="primary" decorative />
                )}
                {title ? (
                  <p className="font-heading text-sm font-semibold text-foreground break-words">
                    {title}
                  </p>
                ) : null}
                {message ? (
                  <p className="max-w-sm text-xs text-muted-foreground break-words">
                    {message}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {mode === "cards" ? (
            <div className="space-y-3">
              {title || message ? (
                <div className="space-y-0.5">
                  {title ? (
                    <p className="text-sm font-medium text-foreground">
                      {title}
                    </p>
                  ) : null}
                  {message ? (
                    <p className="text-xs text-muted-foreground">{message}</p>
                  ) : null}
                </div>
              ) : null}
              <div
                className={cn(
                  "grid grid-cols-1 gap-4 @min-[640px]/section:grid-cols-2",
                  safeCount >= 3 && "@min-[1024px]/section:grid-cols-3"
                )}
              >
                {rows.map((idx) => (
                  <Card key={idx} size="sm" className="min-w-0">
                    <CardHeader className="gap-2">
                      <Skeleton className="h-4 w-28 motion-reduce:animate-none" />
                      <Skeleton className="h-3 w-full motion-reduce:animate-none" />
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      <Skeleton className="h-7 w-24 motion-reduce:animate-none" />
                      <Skeleton className="h-3 w-3/4 motion-reduce:animate-none" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}

          {mode === "table" ? (
            <Card className="min-w-0">
              <CardContent className="space-y-4">
                {title || message ? (
                  <div className="space-y-1">
                    {title ? (
                      <p className="text-sm font-medium text-foreground">
                        {title}
                      </p>
                    ) : null}
                    {message ? (
                      <p className="text-xs text-muted-foreground">{message}</p>
                    ) : null}
                  </div>
                ) : null}

                <div className="overflow-hidden rounded-xl border border-border">
                  <div
                    style={{
                      gridTemplateColumns: `repeat(${safeColumns}, minmax(0, 1fr))`,
                    }}
                    className="grid gap-3 border-b border-border bg-muted/40 px-4 py-3"
                  >
                    {cols.map((colIdx) => (
                      <Skeleton
                        key={colIdx}
                        className="h-3.5 w-3/4 motion-reduce:animate-none"
                      />
                    ))}
                  </div>
                  <div className="divide-y divide-border">
                    {rows.map((rowIdx) => (
                      <div
                        key={rowIdx}
                        style={{
                          gridTemplateColumns: `repeat(${safeColumns}, minmax(0, 1fr))`,
                        }}
                        className="grid gap-3 px-4 py-3"
                      >
                        {cols.map((colIdx) => (
                          <Skeleton
                            key={colIdx}
                            className={cn(
                              "h-3.5 motion-reduce:animate-none",
                              colIdx === 0 ? "w-4/5" : "w-2/3"
                            )}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {mode === "list" ? (
            <Card className="min-w-0">
              <CardContent className="space-y-4">
                {title || message ? (
                  <div className="space-y-1">
                    {title ? (
                      <p className="text-sm font-medium text-foreground">
                        {title}
                      </p>
                    ) : null}
                    {message ? (
                      <p className="text-xs text-muted-foreground">{message}</p>
                    ) : null}
                  </div>
                ) : null}
                <div className="divide-y divide-border rounded-xl border border-border">
                  {rows.map((idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Skeleton className="size-9 shrink-0 rounded-full motion-reduce:animate-none" />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <Skeleton className="h-3.5 w-44 max-w-full motion-reduce:animate-none" />
                          <Skeleton className="h-3 w-64 max-w-full motion-reduce:animate-none" />
                        </div>
                      </div>
                      <Skeleton className="h-6 w-16 shrink-0 motion-reduce:animate-none" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </ErrorBoundary>
    </CompoundContainer>
  );
};
