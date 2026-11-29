import { cn } from "cn";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";
import {
  resolveVisualVariant,
  type ComponentVisualVariant,
} from "~/puck/components/visual-variants";

interface Link {
  label: string;
  url: string;
}

interface PrimaryLinks extends Omit<Link, "url"> {
  url?: string;
  items: Link[];
}

export interface FooterProps {
  visualVariant?: ComponentVisualVariant<"Footer">;
  companyName: string;
  tagLine?: string;
  padding?: CompoundContainerProps["padding"];
  address?: string;
  legalLinks: Link[];
  navigation: PrimaryLinks[];
}

export const Footer = (props: FooterProps) => {
  const isEditorMode = useIsEditorMode();

  const variant = resolveVisualVariant("Footer", props.visualVariant);
  const styles: Partial<Record<"surface" | "layout" | "identification" | "title" | "tagline" | "details" | "legal" | "navigation" | "group" | "groupTitle", string>> = {
    original: {},
    minimal: {
      surface: "border-t bg-background text-foreground",
      layout: "gap-5 @min-[1024px]/section:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]",
      identification: "gap-3",
      title: "text-base @min-[768px]/section:text-base",
      tagline: "text-foreground/85 @min-[768px]/section:text-sm",
      details: "gap-x-5 gap-y-2 text-foreground/85 @min-[768px]/section:text-xs",
      legal: "flex-row flex-wrap gap-x-3",
      navigation: "gap-4 @min-[1024px]/section:grid-cols-2",
      group: "flex-row flex-wrap items-baseline gap-x-3 gap-y-1",
      groupTitle: "text-sm font-semibold",
    },
    columns: {
      surface: "border-t bg-muted/40 text-foreground",
      layout: "gap-7 @min-[1024px]/section:grid-cols-1",
      identification: "w-full flex-wrap items-start justify-between gap-x-8 gap-y-4 @min-[768px]/section:flex-row",
      title: "text-xl @min-[768px]/section:text-2xl",
      tagline: "text-foreground/85",
      details: "gap-x-6 gap-y-3 text-foreground/85",
      navigation: "gap-x-8 gap-y-6 border-t pt-6 @min-[768px]/section:grid-cols-3",
      group: "gap-3",
      groupTitle: "text-sm font-semibold",
    },
    editorial: {
      surface: "border-t bg-background text-foreground",
      layout: "gap-8 @min-[1024px]/section:grid-cols-1",
      identification: "gap-6",
      title: "text-4xl leading-none @min-[768px]/section:text-6xl",
      tagline: "max-w-prose text-base text-foreground/85 @min-[768px]/section:text-lg",
      details: "w-full items-start justify-between gap-x-8 gap-y-3 border-y py-4 text-foreground/85",
      legal: "flex-row flex-wrap gap-x-4",
      navigation: "gap-x-8 gap-y-5",
      group: "gap-2",
      groupTitle: "font-heading text-lg font-semibold",
    },
  }[variant];
  const linkClass = variant === "original"
    ? "hover:text-background hover:underline"
    : "hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring";

  return (
    <CompoundContainer
      padding={props.padding}
      className={cn("bg-foreground text-background", styles.surface)}
    >
      <div data-visual-variant={variant} className={cn("grid items-start gap-10 @min-[1024px]/section:grid-cols-2", styles.layout, variant !== "original" && "wrap-anywhere")}>
        <div className={cn("flex flex-col items-start gap-6", styles.identification)}>
          <div className="flex flex-col gap-2">
            <h2 className={cn("font-heading text-2xl font-semibold tracking-tight @min-[768px]/section:text-3xl", styles.title)}>
              {props.companyName}
            </h2>
            {props.tagLine ? (
              <p className={cn("max-w-lg text-sm leading-relaxed text-background/75 @min-[768px]/section:text-base", styles.tagline)}>
                {props.tagLine}
              </p>
            ) : null}
          </div>
          <div className={cn("flex flex-wrap gap-12 text-xs leading-relaxed text-background/75 @min-[768px]/section:text-sm", styles.details)}>
            {props.address ? (
              <p style={{ whiteSpace: "pre-line" }}>{props.address}</p>
            ) : null}
            <div className={cn("flex flex-col gap-1", styles.legal)}>
              {props.legalLinks?.map((link, index) => (
                <a
                  key={index}
                  href={link.url || "#"}
                  onClick={isEditorMode ? (e) => e.preventDefault() : undefined}
                  className={linkClass}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </div>
        <div
          role={variant !== "original" ? "navigation" : undefined}
          aria-label={variant !== "original" ? "Navegação do rodapé" : undefined}
          className={cn("grid gap-8 @min-[640px]/section:grid-cols-2 @min-[1024px]/section:grid-cols-3", styles.navigation)}
        >
          {props.navigation?.map((item, index) => (
            <div key={index} className={cn("flex flex-col items-start gap-2", styles.group)}>
              {item.url ? (
                <a
                  href={item.url}
                  onClick={isEditorMode ? (e) => e.preventDefault() : undefined}
                  className={cn("text-base font-medium hover:underline", styles.groupTitle, variant !== "original" && linkClass)}
                >
                  {item.label}
                </a>
              ) : (
                <p className={cn("text-base font-medium", styles.groupTitle)}>{item.label}</p>
              )}
              {item.items?.map((subItem, subIndex) => (
                <a
                  key={subIndex}
                  href={subItem.url || "#"}
                  onClick={isEditorMode ? (e) => e.preventDefault() : undefined}
                  className={cn("text-sm", variant === "original" ? "text-background/75" : "text-foreground/85", linkClass)}
                >
                  {subItem.label}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </CompoundContainer>
  );
};
