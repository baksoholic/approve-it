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
import type React from "react";
import { useState } from "react";

export type Route = {
  id: string;
  title: string;
  icon?: React.ReactNode;
  link: string;
  activeRoutes?: string[]; // Additional routes that should mark this menu as active
  subs?: {
    title: string;
    link: string;
    icon?: React.ReactNode;
  }[];
};

export default function DashboardNavigation({ routes }: { routes: Route[] }) {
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
    <SidebarMenu>
      {routes.map((route) => {
        const isChildActive = route.subs?.some(sub => isLinkActive(sub.link));
        const isOpen = !isCollapsed && (openCollapsible === route.id || isChildActive);
        const hasSubRoutes = !!route.subs?.length;

        // Auto-open if child is active and we haven't explicitly closed it (simplified logic: just force open if child active for now, or sync state)
        // Better: Initialize openCollapsible based on active route?
        // For now, let's just make sure "isOpen" reflects active child if not controlled.
        // Actually, just let the user control it, but highlight the child.
        // Wait, "isOpen" definition in original code: const isOpen = !isCollapsed && openCollapsible === route.id;

        // Let's stick to original isOpen logic for now to avoid breaking collapse behavior, unless requested.
        // But the user usually expects the parent to be open if child is active.

        // Updating isOpen logic to include active child state:
        const effectivelyOpen = isOpen || (!!isChildActive && !isCollapsed);

        return (
          <SidebarMenuItem key={route.id}>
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
                      "flex w-full items-center rounded-lg px-2 transition-colors hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-black dark:hover:text-white",
                      effectivelyOpen
                        ? "bg-neutral-200 dark:bg-neutral-700 font-bold text-black dark:text-white"
                        : "text-muted-foreground",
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
                              className="flex items-center rounded-md px-4 py-1.5 text-sm font-medium text-muted-foreground hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-black dark:hover:text-white data-[active=true]:bg-neutral-200 dark:data-[active=true]:bg-neutral-700 data-[active=true]:font-bold data-[active=true]:text-black dark:data-[active=true]:text-white"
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
              <SidebarMenuButton tooltip={route.title} asChild isActive={isLinkActive(route.link, route.activeRoutes)}>
                <Link
                  href={route.link}
                  className={cn(
                    "flex items-center rounded-lg px-2 transition-colors text-muted-foreground hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-black dark:hover:text-white data-[active=true]:bg-neutral-200 dark:data-[active=true]:bg-neutral-700 data-[active=true]:font-bold data-[active=true]:text-black dark:data-[active=true]:text-white",
                    isCollapsed && "justify-center"
                  )}
                >
                  {route.icon}
                  {!isCollapsed && (
                    <span className="ml-2 text-sm font-medium">
                      {route.title}
                    </span>
                  )}
                </Link>
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
