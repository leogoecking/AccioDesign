import { cn } from "cn";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb";
import {
  CompoundBadge,
  type CompoundBadgeProps,
} from "~/puck/components/badge";
import {
  CompoundButton,
  type CompoundButtonProps,
} from "~/puck/components/button";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";
import {
  resolveVisualVariant,
  type ComponentVisualVariant,
} from "~/puck/components/visual-variants";

export interface BreadcrumbNavProps {
  visualVariant?: ComponentVisualVariant<"BreadcrumbNav">;
  items: { label: string; url: string }[];
  currentPage: string;
  badge?: CompoundBadgeProps;
  action?: CompoundButtonProps;
  padding?: CompoundContainerProps["padding"];
}

export const BreadcrumbNav = ({
  visualVariant,
  items = [],
  currentPage,
  badge,
  action,
  padding,
}: BreadcrumbNavProps) => {
  const isEditorMode = useIsEditorMode();

  const variant = resolveVisualVariant("BreadcrumbNav", visualVariant);
  const styles: Partial<Record<"frame" | "list" | "link" | "page" | "separator", string>> = {
    original: {},
    minimal: {
      frame: "items-baseline gap-x-6 gap-y-2 rounded-none border-0 border-b bg-transparent px-0 pb-2 pt-0",
      list: "gap-x-2 text-xs",
      link: "underline-offset-4 hover:underline",
      page: "font-semibold",
    },
    segmented: {
      frame: "gap-3 rounded-md bg-muted/50 p-2",
      list: "w-fit gap-0 rounded-md border bg-background p-0.5 sm:gap-0",
      link: "inline-block px-2.5 py-1.5 underline-offset-4 hover:underline",
      separator: "px-0.5",
      page: "inline-block rounded-sm bg-foreground px-2.5 py-1.5 font-medium text-background",
    },
    pill: {
      frame: "gap-3 rounded-none border-0 bg-transparent px-0 py-1",
      list: "gap-2 sm:gap-2",
      separator: "hidden",
      link: "inline-block rounded-full border bg-background px-3 py-1 text-xs hover:bg-accent",
      page: "inline-block rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground",
    },
  }[variant];

  return (
    <CompoundContainer padding={padding}>
      <div
        data-visual-variant={variant}
        className={cn("flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card px-4 py-3", styles.frame)}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Breadcrumb {...(variant === "original" ? {} : { "aria-label": "Trilha de navegação" })}>
            <BreadcrumbList className={styles.list}>
              {items.map((item, index) => (
                <Fragment key={index}>
                  <BreadcrumbItem>
                    <BreadcrumbLink
                      href={item.url || "#"}
                      className={cn(styles.link, variant !== "original" && "text-foreground/85 wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring")}
                      onClick={
                        isEditorMode ? (e) => e.preventDefault() : undefined
                      }
                    >
                      {item.label}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className={styles.separator} />
                </Fragment>
              ))}
              <BreadcrumbItem>
                <BreadcrumbPage className={cn(styles.page, variant !== "original" && "wrap-anywhere")}>
                  {currentPage}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {badge?.label ? (
            <CompoundBadge
              label={badge.label}
              url={badge.url}
              variant={badge.variant}
            />
          ) : null}
        </div>
        {action?.label ? (
          <CompoundButton
            label={action.label}
            url={action.url}
            variant={action.variant}
            size={action.size}
            className={variant !== "original" ? "h-auto max-w-full whitespace-normal text-start wrap-anywhere" : undefined}
            icon={action.icon}
          />
        ) : null}
      </div>
    </CompoundContainer>
  );
};
