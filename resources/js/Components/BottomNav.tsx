"use client";

import { Link, usePage } from "@inertiajs/react";
import { cn } from "@/lib/utils";
import { dashboardRoutes, Route } from "@/Components/Sidebar03/app-sidebar";
import { PageProps } from "@/types";

interface BottomNavProps {
    className?: string;
}

export function BottomNav({ className }: BottomNavProps) {
    const page = usePage<PageProps>();
    const user = page.props.auth.user;
    const currentUrl = page.url;

    // Filter routes based on user role (same logic as sidebar)
    const filteredRoutes = dashboardRoutes.filter(
        (route) =>
            !route.allowedRoles ||
            (user?.role?.key && route.allowedRoles.includes(user.role.key))
    );

    // Limit to max 5 items for bottom nav
    const navRoutes = filteredRoutes.slice(0, 5);

    return (
        <nav
            className={cn(
                "fixed bottom-0 left-0 right-0 z-50 border-t bg-white/95 backdrop-blur-sm md:hidden safe-area-bottom",
                className
            )}
        >
            <div className="flex h-16 items-center justify-around px-2">
                {navRoutes.map((routeItem) => {
                    // Enhanced active state logic (matches desktop sidebar)
                    const isLinkActive = (link: string, additionalRoutes?: string[]) => {
                        try {
                            // Extract only pathname from current URL (ignore query params)
                            const currentPath = currentUrl.split('?')[0];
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

                    const isActive = isLinkActive(routeItem.link, routeItem.activeRoutes);

                    return (
                        <Link
                            key={routeItem.id}
                            href={routeItem.link}
                            className={cn(
                                "flex items-center justify-center relative",
                                "transition-all duration-300 ease-in-out",
                                isActive
                                    ? "px-4 py-2 bg-primary/15 rounded-full gap-2"
                                    : "px-3 py-2 gap-0.5 flex-col"
                            )}
                        >
                            {isActive ? (
                                // Active state: horizontal layout with icon + text in pill
                                <>
                                    <div className="flex h-5 w-5 items-center justify-center text-primary transition-all duration-300">
                                        {routeItem.icon}
                                    </div>
                                    <span className="text-xs font-semibold text-primary whitespace-nowrap animate-in fade-in duration-200">
                                        {routeItem.title}
                                    </span>
                                </>
                            ) : (
                                // Inactive state: vertical layout, icon only
                                <>
                                    <div className="flex h-6 w-6 items-center justify-center text-muted-foreground transition-all duration-300">
                                        {routeItem.icon}
                                    </div>
                                </>
                            )}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
