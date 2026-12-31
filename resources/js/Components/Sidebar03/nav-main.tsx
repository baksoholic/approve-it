"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/Components/ui/collapsible";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuItem as SidebarMenuSubItem,
  useSidebar,
} from "@/Components/ui/sidebar";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Link, usePage } from "@inertiajs/react";
import React, { useState } from "react";

export type Route = {
  id: string;
  title: string;
  section?: string;
  icon?: React.ReactNode;
  link: string;
  badgeKey?: 'pending_approvals' | 'pending_processing';
  badgeUrgent?: boolean;
  activeRoutes?: string[]; // Additional routes that should mark this menu as active
  subs?: {
    title: string;
    link: string;
    icon?: React.ReactNode;
  }[];
};

export default function DashboardNavigation({
  routes,
  badges,
}: {
  routes: Route[];
  badges?: {
    pending_approvals?: number;
    pending_processing?: number;
  };
}) {
  const { state } = useSidebar();
  const { url } = usePage();
  const isCollapsed = state === "collapsed";
  const [openCollapsible, setOpenCollapsible] = useState<string | null>(null);

  const isLinkActive = (link: string, additionalRoutes?: string[]) => {
    try {
      // Extract only pathname from current URL (ignore query params)
      const currentPath = url.split('?')[0];
      const linkPath = new URL(link).pathname;
      const isMainLinkActive = currentPath === linkPath || currentPath.startsWith(linkPath + '/');

      if (isMainLinkActive) return true;

      // Check additional routes (e.g., /admin/forms should also activate Forms menu)
      if (additionalRoutes) {
        return additionalRoutes.some(route => {
          try {
            const routePath = new URL(route).pathname;
            return currentPath === routePath || currentPath.startsWith(routePath + '/');
          } catch {
            return currentPath === route || currentPath.startsWith(route + '/');
          }
        });
      }

      return false;
    } catch (e) {
      return false;
    }
  };

  return (
    <SidebarMenu className="space-y-1">
      {routes.map((route, index) => {
        const isChildActive = route.subs?.some(sub => isLinkActive(sub.link));
        const isOpen = !isCollapsed && (openCollapsible === route.id || isChildActive);
        const hasSubRoutes = !!route.subs?.length;
        const effectivelyOpen = isOpen || (!!isChildActive && !isCollapsed);
        const isActive = isLinkActive(route.link, route.activeRoutes);
        const badgeCount = route.badgeKey ? (badges?.[route.badgeKey] || 0) : 0;
        const showSectionHeader =
          !isCollapsed &&
          route.section &&
          (index === 0 || routes[index - 1]?.section !== route.section);

        return (
          <React.Fragment key={route.id}>
            {showSectionHeader && (
              <div className={cn(
                "px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70",
                index > 0 ? "pt-4 pb-1" : "pb-1"
              )}>
                {route.section}
              </div>
            )}
            <SidebarMenuItem>
              {hasSubRoutes ? (
                <Collapsible
                  open={effectivelyOpen}
                  onOpenChange={(open) =>
                    setOpenCollapsible(open ? route.id : null)
                  }
                  className="w-full"
                >
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      isActive={isChildActive}
                      className={cn(
                        "flex w-full items-center rounded-lg px-2.5 py-2 transition-all hover:bg-primary/5 hover:text-primary",
                        effectivelyOpen
                          ? "bg-primary/10 font-semibold text-primary"
                          : "text-sidebar-foreground/80",
                        isCollapsed && "justify-center"
                      )}
                    >
                      {route.icon}
                      {!isCollapsed && (
                        <span className="ml-2 flex-1 text-sm font-medium">
                          {route.title}
                        </span>
                      )}
                      {!isCollapsed && hasSubRoutes && (
                        <span className="ml-auto">
                          {effectivelyOpen ? (
                            <ChevronUp className="size-4" />
                          ) : (
                            <ChevronDown className="size-4" />
                          )}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>

                  {!isCollapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub className="my-1 ml-3.5 ">
                        {route.subs?.map((subRoute) => (
                          <SidebarMenuSubItem
                            key={`${route.id}-${subRoute.title}`}
                            className="h-auto"
                          >
                            <SidebarMenuSubButton asChild isActive={isLinkActive(subRoute.link)}>
                              <Link
                                href={subRoute.link}
                                className="flex items-center rounded-md px-4 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/5 hover:text-primary data-[active=true]:bg-primary/10 data-[active=true]:font-semibold data-[active=true]:text-primary"
                              >
                                {subRoute.title}
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </Collapsible>
              ) : (
                <SidebarMenuButton tooltip={route.title} asChild isActive={isActive}>
                  <Link
                    href={route.link}
                    className={cn(
                      "relative flex items-center rounded-lg px-2.5 py-2 transition-all text-sidebar-foreground/80 hover:bg-primary/5 hover:text-primary data-[active=true]:bg-gradient-to-r data-[active=true]:from-primary/15 data-[active=true]:to-primary/5 data-[active=true]:font-semibold data-[active=true]:text-primary data-[active=true]:shadow-sm",
                      "data-[active=true]:before:content-[''] data-[active=true]:before:absolute data-[active=true]:before:left-0 data-[active=true]:before:top-1/2 data-[active=true]:before:-translate-y-1/2 data-[active=true]:before:w-1 data-[active=true]:before:h-5 data-[active=true]:before:rounded-r-full data-[active=true]:before:bg-primary",
                      isCollapsed && "justify-center"
                    )}
                  >
                    <span className="shrink-0">{route.icon}</span>
                    {!isCollapsed && (
                      <span className="ml-2.5 flex-1 truncate text-sm">
                        {route.title}
                      </span>
                    )}
                    {!isCollapsed && badgeCount > 0 && (
                      <span
                        className={cn(
                          "ml-auto inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none text-white",
                          route.badgeUrgent
                            ? "bg-red-500 pulse-badge-ring"
                            : "bg-primary"
                        )}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </Link>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          </React.Fragment>
        );
      })}
    </SidebarMenu>
  );
}
