import type { VisualSlot } from "~/puck/components/visual-slot";
import { cn } from "cn";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "~/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { PuckIcon, type IconName } from "~/puck/components/icon";
import {
  resolveVisualVariant,
  type ComponentVisualVariant,
} from "~/puck/components/visual-variants";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";
import { useLayoutMode } from "~/puck/context/visual-layout-context";

export interface SidebarNavItem {
  label: string;
  url?: string;
  icon?: IconName;
  badge?: string;
  active?: boolean;
}

export interface SidebarNavGroup {
  title: string;
  items: SidebarNavItem[];
}

export interface AppSidebarViewProps {
  visualVariant?: ComponentVisualVariant<"AppSidebar">;
  brandName: string;
  brandSubtitle?: string;
  brandIcon?: IconName;
  groups: SidebarNavGroup[];
  user?: {
    name: string;
    role?: string;
    initials?: string;
  };
  bordered?: boolean;
  content: VisualSlot;
}

type SidebarVariantClasses = Partial<Record<
  "mobile" | "mobileBrand" | "mobileNav" | "top" | "topLayout" | "topBrand" |
  "topNav" | "topUser" | "rail" | "railNav" | "railLink" | "sidebar" |
  "sidebarHeader" | "sidebarBrand" | "mark" | "brandName" | "group" |
  "groupTitle" | "menuButton" | "sidebarFooter",
  string
>>;

const styles: Record<ComponentVisualVariant<"AppSidebar">, SidebarVariantClasses> = {
  original: {},
  minimal: {
    mobileBrand: "py-2",
    mobileNav: "gap-1 border-t-0 py-1.5",
    top: "py-2",
    topLayout: "gap-x-5 gap-y-1",
    topNav: "@min-[1024px]/shell:mr-auto",
    rail: "w-12 py-2",
    railNav: "gap-1 pt-0",
    railLink: "rounded-sm",
    sidebar: "w-52",
    sidebarHeader: "border-b-0 px-3 pb-1 pt-3",
    sidebarBrand: "min-w-0 gap-2",
    mark: "size-7 shrink-0 rounded-sm bg-transparent text-sidebar-foreground",
    brandName: "truncate",
    group: "px-3 py-1",
    groupTitle: "h-6 px-2",
    menuButton: "h-8 rounded-sm",
    sidebarFooter: "px-3 py-2",
  },
  floating: {
    mobile: "mx-3 mt-3 overflow-hidden rounded-xl border bg-sidebar",
    mobileNav: "bg-sidebar-accent/25",
    top: "mx-3 mt-3 rounded-xl border @min-[1024px]/shell:mx-5",
    topLayout: "gap-y-2",
    topNav: "rounded-lg bg-sidebar-accent/35 p-1 @min-[1024px]/shell:pt-1",
    rail: "m-3 self-start gap-5 rounded-xl border px-1 py-2 shadow-xs",
    railNav: "gap-2 pt-1",
    sidebar: "m-3 me-0 w-54 self-start rounded-xl border shadow-xs",
    sidebarHeader: "border-b-0 px-3 pt-4",
    sidebarBrand: "min-w-0 gap-2.5",
    mark: "shrink-0",
    brandName: "truncate",
    group: "px-2 py-1",
    groupTitle: "h-7",
    menuButton: "rounded-lg",
    sidebarFooter: "mx-2 mt-3 p-2",
  },
  executive: {
    mobileBrand: "items-start px-4 py-4",
    mobileNav: "gap-2 py-2.5",
    top: "py-4",
    topLayout: "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3",
    topBrand: "min-w-0",
    topNav: "col-span-full w-full border-t pt-2 @min-[1024px]/shell:order-3 @min-[1024px]/shell:w-full @min-[1024px]/shell:pt-2",
    topUser: "@min-[1024px]/shell:order-2",
    rail: "w-20 py-4",
    railNav: "gap-2 border-t pt-3",
    railLink: "size-10",
    sidebar: "w-56 @min-[1024px]/shell:w-64",
    sidebarHeader: "px-4 pb-5 pt-5",
    sidebarBrand: "min-w-0 flex-col items-start gap-3",
    mark: "size-9 shrink-0",
    brandName: "font-heading text-lg leading-tight wrap-anywhere",
    group: "px-3 py-3",
    groupTitle: "h-auto pb-2 pt-1 font-semibold",
    menuButton: "h-9",
    sidebarFooter: "p-4",
  },
};

const focusClass = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring";

function getAllNavItems(groups: SidebarNavGroup[]): SidebarNavItem[] {
  return groups.flatMap((group) => group.items || []);
}

export const AppSidebar = ({
  visualVariant,
  brandName,
  brandSubtitle,
  brandIcon = "layout-dashboard",
  groups = [],
  user,
  bordered = true,
  content: Content,
}: AppSidebarViewProps) => {
  const isEditorMode = useIsEditorMode();
  const { navigationMode, density } = useLayoutMode();
  const variant = resolveVisualVariant("AppSidebar", visualVariant);
  const style = styles[variant];
  const customized = variant !== "original";
  const flatItems = getAllNavItems(groups);
  const supportingText = customized ? "text-sidebar-foreground" : "text-muted-foreground";
  const avatarColor = customized ? "bg-sidebar text-sidebar-foreground" : undefined;
  const activeLink = customized
    ? "bg-sidebar-accent/55 font-semibold text-sidebar-foreground"
    : "bg-sidebar-accent text-sidebar-accent-foreground";
  const inactiveLink = customized
    ? "text-sidebar-foreground hover:bg-sidebar-accent/35"
    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground";

  const mainPaddingClass =
    density === "compact"
      ? "p-3 @min-[768px]/shell:p-4"
      : density === "comfortable"
        ? "p-5 @min-[768px]/shell:p-8"
        : "p-4 @min-[768px]/shell:p-6";

  const preventInEditor = (event: React.MouseEvent) => {
    if (isEditorMode) {
      event.preventDefault();
    }
  };

  const renderMobileStrip = (extraClassName = "@min-[768px]/shell:hidden") => (
    <div className={cn("border-b bg-sidebar text-sidebar-foreground", extraClassName, style.mobile)}>
      <div className={cn("flex items-center justify-between gap-3 px-4 py-3", style.mobileBrand)}>
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <PuckIcon name={brandIcon} className="size-4" />
          </div>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className={cn("truncate text-sm font-semibold", style.brandName)}>{brandName}</span>
            {brandSubtitle ? (
              <span className={cn("truncate text-xs", supportingText)}>
                {brandSubtitle}
              </span>
            ) : null}
          </div>
        </div>
        {user?.name ? (
          <Avatar
            size="sm"
            role={customized ? "img" : undefined}
            aria-label={customized ? user.name : undefined}
          >
            <AvatarFallback className={avatarColor}>
              {user.initials || user.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ) : null}
      </div>
      {flatItems.length > 0 ? (
        <nav
          aria-label="Navegação principal"
          className={cn("flex items-center gap-1.5 overflow-x-auto border-t px-3 py-2", style.mobileNav)}
        >
          {flatItems.map((item, idx) => (
            <a
              key={idx}
              href={item.url || "#"}
              aria-current={customized && item.active ? "page" : undefined}
              onClick={preventInEditor}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                customized && focusClass,
                item.active ? activeLink : inactiveLink
              )}
            >
              <PuckIcon name={item.icon} className="size-3.5" />
              <span>{item.label}</span>
              {item.badge ? (
                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                  {item.badge}
                </Badge>
              ) : null}
            </a>
          ))}
        </nav>
      ) : null}
    </div>
  );

  return (
    <ErrorBoundary>
      <div className="accio-navigation-frame @container/shell mx-auto w-full min-w-0 px-3 py-3 sm:px-6 sm:py-4">
        <div
          data-testid="app-sidebar-shell"
          data-nav-mode={navigationMode}
          data-visual-variant={variant}
          className={cn("accio-application-shell overflow-hidden rounded-2xl bg-background", {
            "border shadow-sm": bordered,
          })}
        >
          {navigationMode === "topnav" ? (
            <div className="accio-shell-body flex flex-col">
              <header className={cn("border-b bg-sidebar px-4 py-3 text-sidebar-foreground", style.top)}>
                <div className={cn("flex flex-wrap items-center justify-between gap-4", style.topLayout)}>
                  <div className={cn("flex items-center gap-3", style.topBrand)}>
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                      <PuckIcon name={brandIcon} className="size-4" />
                    </div>
                    <div className={cn("flex flex-col leading-tight", customized && "min-w-0 wrap-anywhere")}>
                      <span className={cn("text-sm font-semibold", style.brandName)}>{brandName}</span>
                      {brandSubtitle ? (
                        <span className={cn("text-xs", supportingText)}>
                          {brandSubtitle}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <nav
                    aria-label="Navegação superior"
                    className={cn("order-3 flex min-w-0 w-full flex-wrap items-center gap-1 pt-1 @min-[1024px]/shell:order-2 @min-[1024px]/shell:w-auto @min-[1024px]/shell:pt-0", style.topNav)}
                  >
                    {flatItems.map((item, idx) => (
                      <a
                        key={idx}
                        href={item.url || "#"}
                        aria-current={customized && item.active ? "page" : undefined}
                        onClick={preventInEditor}
                        className={cn(
                          "inline-flex max-w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                          customized && `wrap-anywhere ${focusClass}`,
                          item.active ? activeLink : inactiveLink
                        )}
                      >
                        <PuckIcon name={item.icon} className="size-4" />
                        <span>{item.label}</span>
                        {item.badge ? (
                          <Badge
                            variant="secondary"
                            className="h-5 px-1.5 text-[11px] tabular-nums"
                          >
                            {item.badge}
                          </Badge>
                        ) : null}
                      </a>
                    ))}
                  </nav>

                  {user?.name ? (
                    <div className={cn("order-2 flex items-center gap-2.5 @min-[1024px]/shell:order-3", style.topUser)}>
                      <Avatar size="sm">
                        <AvatarFallback className={avatarColor}>
                          {user.initials || user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="hidden min-w-0 flex-col leading-tight @min-[640px]/shell:flex">
                        <span className="truncate text-xs font-medium">
                          {user.name}
                        </span>
                        {user.role ? (
                          <span className={cn("truncate text-[11px]", supportingText)}>
                            {user.role}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </header>
              <main className={cn("min-w-0 flex-1 bg-background", mainPaddingClass)}>
                {Content ? <Content /> : null}
              </main>
            </div>
          ) : navigationMode === "rail" ? (
            <div className="accio-shell-body flex flex-col @min-[768px]/shell:flex-row">
              {renderMobileStrip("@min-[768px]/shell:hidden")}
              <aside
                aria-label="Navegação compacta"
                className={cn("hidden w-16 shrink-0 flex-col items-center justify-between border-r bg-sidebar py-3 text-sidebar-foreground @min-[768px]/shell:flex", style.rail)}
              >
                <div className="flex flex-col items-center gap-3">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
                        <PuckIcon name={brandIcon} className="size-4" />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {brandName}
                      {brandSubtitle ? ` — ${brandSubtitle}` : ""}
                    </TooltipContent>
                  </Tooltip>

                  <nav className={cn("flex flex-col items-center gap-1.5 pt-2", style.railNav)}>
                    {flatItems.map((item, idx) => (
                      <Tooltip key={idx}>
                        <TooltipTrigger asChild>
                          <a
                            href={item.url || "#"}
                            aria-current={customized && item.active ? "page" : undefined}
                            onClick={preventInEditor}
                            aria-label={item.label}
                            className={cn(
                              "relative flex size-9 items-center justify-center rounded-lg transition-colors",
                              style.railLink,
                              customized && focusClass,
                              item.active ? activeLink : inactiveLink,
                              !customized && !item.active && "text-sidebar-foreground/75"
                            )}
                          >
                            <PuckIcon
                              name={item.icon || "layers"}
                              className="size-4"
                            />
                            {item.badge ? (
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-sidebar-primary"
                              />
                            ) : null}
                          </a>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          <span>{item.label}</span>
                          {item.badge ? ` (${item.badge})` : ""}
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </nav>
                </div>

                {user?.name ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="pt-2">
                        <Avatar size="sm">
                          <AvatarFallback className={avatarColor}>
                            {user.initials || user.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {user.name}
                      {user.role ? ` · ${user.role}` : ""}
                    </TooltipContent>
                  </Tooltip>
                ) : null}
              </aside>
              <main className={cn("min-w-0 flex-1 bg-background", mainPaddingClass)}>
                {Content ? <Content /> : null}
              </main>
            </div>
          ) : (
            <div className="accio-shell-body flex flex-col">
              {renderMobileStrip("@min-[768px]/shell:hidden")}
              <SidebarProvider className="min-h-0 w-full flex-1">
                <Sidebar collapsible="none" className={cn("hidden h-auto shrink-0 border-r @min-[768px]/shell:flex", style.sidebar)}>
                  <SidebarHeader className={cn("border-b px-4 py-3", style.sidebarHeader)}>
                    <div className={cn("flex items-center gap-3", style.sidebarBrand)}>
                      <div className={cn("flex size-8 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground", style.mark)}>
                        <PuckIcon name={brandIcon} className="size-4" />
                      </div>
                      <div className={cn("flex flex-col leading-tight", customized && "min-w-0 wrap-anywhere")}>
                        <span className={cn("text-sm font-semibold", style.brandName)}>{brandName}</span>
                        {brandSubtitle ? (
                          <span className={cn("text-xs", supportingText)}>
                            {brandSubtitle}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </SidebarHeader>
                  <SidebarContent role={customized ? "navigation" : undefined} aria-label={customized ? "Navegação principal" : undefined}>
                    {groups.map((group, groupIndex) => (
                      <SidebarGroup key={groupIndex} className={style.group}>
                        {group.title ? (
                          <SidebarGroupLabel className={style.groupTitle}>{group.title}</SidebarGroupLabel>
                        ) : null}
                        <SidebarGroupContent>
                          <SidebarMenu>
                            {group.items?.map((item, itemIndex) => (
                              <SidebarMenuItem key={itemIndex}>
                                <SidebarMenuButton
                                  asChild
                                  isActive={Boolean(item.active)}
                                  className={cn(
                                    style.menuButton,
                                    customized && "hover:bg-sidebar-accent/35 hover:text-sidebar-foreground active:bg-sidebar-accent/55 active:text-sidebar-foreground data-active:bg-sidebar-accent/55 data-active:font-semibold data-active:text-sidebar-foreground"
                                  )}
                                >
                                  <a
                                    href={item.url || "#"}
                                    aria-current={customized && item.active ? "page" : undefined}
                                    onClick={preventInEditor}
                                  >
                                    <PuckIcon name={item.icon} className="size-4" />
                                    <span>{item.label}</span>
                                  </a>
                                </SidebarMenuButton>
                                {item.badge ? (
                                  <SidebarMenuBadge className="tabular-nums">
                                    {item.badge}
                                  </SidebarMenuBadge>
                                ) : null}
                              </SidebarMenuItem>
                            ))}
                          </SidebarMenu>
                        </SidebarGroupContent>
                      </SidebarGroup>
                    ))}
                  </SidebarContent>
                  {user?.name ? (
                    <SidebarFooter className={cn("border-t p-3", style.sidebarFooter)}>
                      <div className="flex items-center gap-3">
                        <Avatar size="sm">
                          <AvatarFallback className={avatarColor}>
                            {user.initials || user.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col leading-tight">
                          <span className="truncate text-xs font-medium">
                            {user.name}
                          </span>
                          {user.role ? (
                            <span className={cn("truncate text-xs", supportingText)}>
                              {user.role}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </SidebarFooter>
                  ) : null}
                </Sidebar>
                <SidebarInset className={cn("min-w-0 flex-1", mainPaddingClass)}>
                  {Content ? <Content /> : null}
                </SidebarInset>
              </SidebarProvider>
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
};
