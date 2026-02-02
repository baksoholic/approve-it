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
            <div className="flex h-14 items-center justify-around">
                {navRoutes.map((routeItem) => {
                    const isActive = currentUrl.startsWith(routeItem.link);

                    return (
                        <Link
                            key={routeItem.id}
                            href={routeItem.link}
                            className={cn(
                                "flex flex-col items-center justify-center gap-0.5 px-3 py-2 text-[10px] transition-colors",
                                isActive
                                    ? "text-primary"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <div
                                className={cn(
                                    "flex h-7 w-7 items-center justify-center rounded-full transition-all",
                                    isActive && "bg-primary/10 scale-110"
                                )}
                            >
                                {routeItem.icon}
                            </div>
                            {/* Show active indicator dot instead of long text */}
                            {isActive && (
                                <div className="h-1 w-1 rounded-full bg-primary mt-0.5" />
                            )}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
