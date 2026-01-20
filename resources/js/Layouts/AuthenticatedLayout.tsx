import ApplicationLogo from '@/Components/ApplicationLogo';
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/Components/ui/sidebar";
import { DashboardSidebar } from "@/Components/Sidebar03/app-sidebar";
import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode } from 'react';
import { PageProps } from '@/types';

export default function Authenticated({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const { auth, flash, errors } = usePage<PageProps>().props;
    const user = auth.user;

    return (
        <SidebarProvider>
            <DashboardSidebar user={user} />
            <SidebarInset>
                <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
                    {header && (
                        <div className="flex-1">
                            {header}
                        </div>
                    )}
                </header>

                {/* Flash Messages */}
                {flash.success && (
                    <div className="mx-auto px-4 sm:px-6 lg:px-8 mt-4">
                        <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 rounded shadow-sm" role="alert">
                            <p>{flash.success}</p>
                        </div>
                    </div>
                )}
                {(flash.error || Object.keys(errors).length > 0) && (
                    <div className="mx-auto px-4 sm:px-6 lg:px-8 mt-4">
                        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-sm" role="alert">
                            <p className="font-bold">Error</p>
                            <p>{flash.error || 'Terdapat kesalahan dalam pengisian formulir. Mohon periksa kembali inputan Anda.'}</p>
                        </div>
                    </div>
                )}
                {flash.warning && (
                    <div className="mx-auto px-4 sm:px-6 lg:px-8 mt-4">
                        <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded shadow-sm" role="alert">
                            <p>{flash.warning}</p>
                        </div>
                    </div>
                )}

                <main className="flex-1 overflow-y-auto p-6">
                    {children}
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
