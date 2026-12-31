import ApplicationLogo from '@/Components/ApplicationLogo';
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/Components/ui/sidebar";
import { DashboardSidebar } from "@/Components/Sidebar03/app-sidebar";
import { BottomNav } from "@/Components/BottomNav";
import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useEffect } from 'react';
import { PageProps } from '@/types';
import { cn } from "@/lib/utils";
import { Toaster } from "@/Components/ui/sonner";
import { toast } from "sonner";

interface AuthenticatedProps {
    header?: ReactNode | boolean;
    children: ReactNode;
    noPadding?: boolean;
    showSidebar?: boolean;
    contentScrollable?: boolean;
}

export default function Authenticated({
    header,
    children,
    noPadding = false,
    showSidebar = true,
    contentScrollable = true,
}: AuthenticatedProps) {
    const { auth, flash, errors } = usePage<PageProps>().props;
    const user = auth.user;

    useEffect(() => {
        if (flash.success) {
            toast.success(flash.success);
        }
        if (flash.error) {
            toast.error("Error", {
                description: flash.error,
            });
        }
        if (flash.warning) {
            toast.warning(flash.warning);
        }
        // Note: Validation errors (from 422) are handled by individual pages
        // to provide more specific error messages
    }, [flash]);

    const mainContent = (
        <>
            {header !== false && (
                <header className={cn("sticky top-0 z-50 flex h-16 shrink-0 items-center gap-2 border-b border-slate-200/80 bg-white/85 backdrop-blur-md px-4 shadow-sm")}>
                    {showSidebar && <SidebarTrigger className="-ml-1 hidden md:flex text-slate-600 hover:text-primary" />}
                    {showSidebar && <div className="w-px h-6 bg-slate-200 mx-2 hidden md:block" />}
                    {header && typeof header !== 'boolean' && (
                        <div className="flex-1">
                            {header}
                        </div>
                    )}
                </header>
            )}

            <main className={cn(
                "flex-1 bg-slate-50/60",
                contentScrollable ? "overflow-y-auto" : "overflow-hidden",
                noPadding ? "" : "p-4 sm:p-6",
                "pb-20 md:pb-6" // Extra padding bottom on mobile for bottom nav
            )}>
                {children}
            </main>
        </>
    );

    if (!showSidebar) {
        return (
            <div className="flex h-screen w-full flex-col bg-gray-50/50 overflow-hidden">
                {mainContent}
                <Toaster richColors />
            </div>
        );
    }

    return (
        <SidebarProvider>
            <DashboardSidebar user={user} />
            <SidebarInset>
                {mainContent}
            </SidebarInset>
            <BottomNav />
            <Toaster richColors />
        </SidebarProvider>
    );
}
