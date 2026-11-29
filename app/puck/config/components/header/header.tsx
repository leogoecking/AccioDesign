import { Fragment, useId, useState } from "react";
import { Menu, MoveRight, X } from "lucide-react";
import { cn } from "cn";
import { Button } from "~/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "~/components/ui/navigation-menu";
import {
  CompoundButton,
  type CompoundButtonProps,
} from "~/puck/components/button";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import {
  resolveVisualVariant,
  type ComponentVisualVariant,
} from "~/puck/components/visual-variants";
import { useEditorOverlayRef, useIsEditorMode } from "~/puck/context/is-editor-mode-context";

type NavigationLink = { label: string };

type SubmenuLink = NavigationLink & {
  url: string;
};

type SecondaryNavigationItem = NavigationLink & {
  url: string;
  variant?: CompoundButtonProps["variant"];
  icon?: CompoundButtonProps["icon"];
  divider?: boolean;
  isHiddenOnMobile?: boolean;
};

type NavigationItem = NavigationLink & {
  url?: string;
  description?: string;
  cta?: CompoundButtonProps;
  items?: SubmenuLink[];
};

export interface HeaderProps {
  visualVariant?: ComponentVisualVariant<"Header">;
  companyName: string;
  primaryNavigation?: NavigationItem[];
  secondaryNavigation?: SecondaryNavigationItem[];
}

const styles = {
  original: {},
  minimal: {
    surface: "bg-background backdrop-blur-none",
    layout: "min-h-14 gap-2 @min-[1024px]/header:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]",
    brand: "@min-[1024px]/header:col-start-1 @min-[1024px]/header:row-start-1 @min-[1024px]/header:justify-start",
    nav: "@min-[1024px]/header:col-start-2 @min-[1024px]/header:row-start-1",
    actions: "gap-1 @min-[1024px]/header:col-start-3 @min-[1024px]/header:row-start-1",
  },
  centered: {
    surface: "bg-background backdrop-blur-none",
    layout: "grid min-h-16 grid-cols-[calc(var(--spacing)*8)_minmax(0,1fr)_calc(var(--spacing)*8)] gap-x-2 gap-y-1 py-2 @min-[1024px]/header:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]",
    brand: "col-start-2 row-start-1 justify-center text-center",
    title: "text-lg @min-[1024px]/header:text-2xl",
    nav: "col-span-full row-start-2 justify-center border-t pt-1",
    actions: "col-span-full row-start-2 justify-start @min-[1024px]/header:col-span-1 @min-[1024px]/header:col-start-3 @min-[1024px]/header:row-start-1 @min-[1024px]/header:justify-end",
    toggle: "col-start-3 row-start-1",
  },
  executive: {
    surface: "bg-background backdrop-blur-none",
    layout: "grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 py-2 @min-[1024px]/header:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
    brand: "col-start-1 row-start-1 @min-[1024px]/header:col-span-full @min-[1024px]/header:justify-start @min-[1024px]/header:border-b @min-[1024px]/header:pb-3 @min-[1024px]/header:pt-1",
    title: "text-xl @min-[1024px]/header:text-3xl",
    nav: "col-start-1 row-start-2",
    actions: "col-start-1 row-start-2 justify-start @min-[1024px]/header:col-start-2 @min-[1024px]/header:justify-end",
    toggle: "col-start-2 row-start-1",
  },
} satisfies Record<ComponentVisualVariant<"Header">, Record<string, string>>;

export const Header = ({
  visualVariant,
  companyName,
  primaryNavigation,
  secondaryNavigation,
}: HeaderProps) => {
  const overlayRef = useEditorOverlayRef();
  const [isOpen, setOpen] = useState(false);
  const isEditorMode = useIsEditorMode();
  const variant = resolveVisualVariant("Header", visualVariant);
  const style: Partial<Record<"surface" | "layout" | "brand" | "title" | "nav" | "actions" | "toggle", string>> = styles[variant];
  const customized = variant !== "original";
  const menuId = useId();
  const toggleId = `${menuId}-toggle`;

  return (
    <ErrorBoundary>
      <header
        data-visual-variant={variant}
        className={cn("@container/header sticky top-0 left-0 z-40 w-full min-w-0 border-b bg-background/95 backdrop-blur-sm", style.surface)}
      >
        <div className={cn("accio-section container relative mx-auto flex min-h-16 flex-row items-center justify-between gap-4 @min-[1024px]/header:grid @min-[1024px]/header:grid-cols-3", style.layout)}>
          <div className={cn("hidden min-w-0 flex-row items-center justify-start gap-2 @min-[1024px]/header:flex", style.nav)}>
            {Array.isArray(primaryNavigation) &&
            primaryNavigation.length > 0 ? (
              <NavigationMenu
                aria-label={customized ? "Navegação do cabeçalho" : undefined}
                className="flex min-w-0 items-start justify-start"
              >
                <NavigationMenuList className={cn("flex min-w-0 flex-row flex-wrap justify-start gap-1", variant === "centered" && "justify-center")}>
                  {primaryNavigation.map((item, index) => (
                    <NavigationMenuItem key={index} className="min-w-0 max-w-full">
                      {item.url ? (
                        <NavigationMenuLink asChild>
                          <CompoundButton
                            url={item.url}
                            label={item.label}
                            variant="ghost"
                            className={customized ? "h-auto max-w-full whitespace-normal text-start wrap-anywhere" : undefined}
                          />
                        </NavigationMenuLink>
                      ) : (
                        <>
                          <NavigationMenuTrigger
                            className={cn("h-auto min-h-9 max-w-full whitespace-normal text-sm font-medium", customized && "wrap-anywhere")}
                            ref={overlayRef}
                          >
                            {item.label}
                          </NavigationMenuTrigger>
                          <NavigationMenuContent className="!w-[440px] p-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="flex h-full flex-col justify-between">
                                <div className="flex flex-col gap-1">
                                  <p className="text-sm font-semibold">
                                    {item.label}
                                  </p>
                                  {item.description ? (
                                    <p className={cn("text-xs", customized ? "text-popover-foreground/85" : "text-muted-foreground")}>
                                      {item.description}
                                    </p>
                                  ) : null}
                                </div>
                                {item.cta?.url ? (
                                  <CompoundButton
                                    label={item.cta.label}
                                    url={item.cta.url}
                                    variant={item.cta.variant}
                                    size={item.cta.size}
                                    icon={item.cta.icon}
                                    className="mt-6"
                                  />
                                ) : null}
                              </div>
                              <div className="flex h-full flex-col justify-end gap-1 text-sm">
                                {item.items?.map((subItem, subIndex) => (
                                  <NavigationMenuLink
                                    key={subIndex}
                                    href={subItem.url}
                                    onClick={
                                      isEditorMode
                                        ? (e) => e.preventDefault()
                                        : undefined
                                    }
                                    className="flex flex-row items-center justify-between rounded-xl px-3 py-2 hover:bg-muted"
                                  >
                                    <span>{subItem.label}</span>
                                    <MoveRight className="size-4 text-muted-foreground" />
                                  </NavigationMenuLink>
                                ))}
                              </div>
                            </div>
                          </NavigationMenuContent>
                        </>
                      )}
                    </NavigationMenuItem>
                  ))}
                </NavigationMenuList>
              </NavigationMenu>
            ) : null}
          </div>
          <div className={cn("flex min-w-0 @min-[1024px]/header:justify-center", style.brand)}>
            <p className={cn("font-heading text-base font-semibold tracking-tight", style.title, customized && "wrap-anywhere")}>
              {companyName}
            </p>
          </div>
          <div className={cn("flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2", style.actions)}>
            {secondaryNavigation?.map((item, index) => (
              <Fragment key={index}>
                <CompoundButton
                  label={item.label}
                  variant={item.variant}
                  icon={item.icon}
                  url={item.url}
                  className={cn(
                    customized && "h-auto min-h-9 max-w-full whitespace-normal text-start wrap-anywhere",
                    item.isHiddenOnMobile && "hidden @min-[768px]/header:inline-flex"
                  )}
                />
                {item.divider ? (
                  <div className="hidden h-5 border-e @min-[768px]/header:inline" />
                ) : null}
              </Fragment>
            ))}
          </div>
          <div
            className={cn("flex shrink-0 items-center justify-end @min-[1024px]/header:hidden", style.toggle)}
            onKeyDown={customized ? (event) => {
              if (event.key === "Escape" && isOpen) {
                event.stopPropagation();
                event.currentTarget.ownerDocument.getElementById(toggleId)?.focus();
                setOpen(false);
              }
            } : undefined}
          >
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setOpen((open) => !open)}
              ref={overlayRef}
              aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
              id={customized ? toggleId : undefined}
              aria-expanded={customized ? isOpen : undefined}
              aria-controls={customized && isOpen ? menuId : undefined}
            >
              {isOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </Button>
            {isOpen && (
              <div
                id={customized ? menuId : undefined}
                role={customized ? "navigation" : undefined}
                aria-label={customized ? "Navegação do cabeçalho" : undefined}
                className={cn("accio-section container absolute top-full right-0 flex w-full flex-col gap-6 border-t bg-background py-4 shadow-lg", customized && "max-h-[60dvh] overflow-y-auto")}
              >
                {primaryNavigation?.map((item, index) => (
                  <div key={index} className="flex flex-col gap-2">
                    {item.url ? (
                      <a
                        href={item.url}
                        className={cn("flex items-center justify-between text-base font-medium", customized && "gap-2 wrap-anywhere focus-visible:outline-2 focus-visible:outline-ring")}
                        onClick={(e) => {
                          if (isEditorMode) e.preventDefault();
                          setOpen(false);
                        }}
                      >
                        <span>{item.label}</span>
                        <MoveRight className="size-4 text-muted-foreground" />
                      </a>
                    ) : (
                      <p className="text-base font-medium">{item.label}</p>
                    )}
                    {customized && !item.url && item.description ? (
                      <p className="text-sm text-foreground/85 wrap-anywhere">{item.description}</p>
                    ) : null}
                    {item.items?.map((subItem, subIndex) => (
                      <a
                        key={subIndex}
                        href={subItem.url}
                        className={cn("flex items-center justify-between text-sm text-muted-foreground", customized && "gap-2 text-foreground/85 wrap-anywhere focus-visible:outline-2 focus-visible:outline-ring")}
                        onClick={(e) => {
                          if (isEditorMode) e.preventDefault();
                          setOpen(false);
                        }}
                      >
                        <span>{subItem.label}</span>
                        <MoveRight className="size-4" />
                      </a>
                    ))}
                    {customized && !item.url && item.cta?.url ? (
                      <CompoundButton {...item.cta} className="h-auto self-start whitespace-normal text-start wrap-anywhere" />
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
    </ErrorBoundary>
  );
};
