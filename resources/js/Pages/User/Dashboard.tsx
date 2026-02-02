import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import { Button } from '@/Components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/Components/ui/card';
import { Progress } from '@/Components/ui/progress';
import { Activity, CheckCircle2, Clock, FileText, Plus, ChevronRight, Users, Layout, FileStack, ChevronDown, ChevronUp, HardDrive } from 'lucide-react';
import { format } from 'date-fns';
import { ActivityLog } from '@/types/forms';
import { useState } from 'react';
import { cn } from "@/lib/utils";

interface Stats {
    // Shared / User Specific
    pending_approvals?: number;
    my_pending_submissions?: number;
    my_total_submissions?: number;
    my_approved_submissions?: number;
    // Super Admin Specific
    total_users?: number;
    total_forms?: number;
    total_submissions?: number;
    global_pending_approvals?: number;
}

interface StorageQuota {
    total: number;
    used: number;
    percentage: number;
    total_human: string;
    used_human: string;
}

interface DashboardProps extends PageProps {
    stats: Stats;
    activities: ActivityLog[];
    isSuperAdmin: boolean;
    storage: StorageQuota | null;
}

export default function Dashboard({ auth, stats, activities = [], isSuperAdmin, storage }: DashboardProps) {
    const [showAllActivities, setShowAllActivities] = useState(false);
    const INITIAL_ACTIVITY_COUNT = 5;
    const visibleActivities = showAllActivities ? activities : activities.slice(0, INITIAL_ACTIVITY_COUNT);

    // Regular User Cards
    const userStatCards = [
        {
            title: "Pending Approvals",
            value: stats.pending_approvals || 0,
            description: "Documents waiting for your review",
            icon: Clock,
            className: "text-warning",
            bgClassName: "bg-warning/10",
        },
        {
            title: "My Active Requests",
            value: stats.my_pending_submissions || 0,
            description: "Your submissions in progress",
            icon: Activity,
            className: "text-primary",
            bgClassName: "bg-primary/10",
        },
        {
            title: "Approved Requests",
            value: stats.my_approved_submissions || 0,
            description: "Your completed submissions",
            icon: CheckCircle2,
            className: "text-success",
            bgClassName: "bg-success/10",
        },
        {
            title: "Total Requests",
            value: stats.my_total_submissions || 0,
            description: "All time submissions",
            icon: FileText,
            className: "text-info",
            bgClassName: "bg-info/10",
        },
    ];

    // Super Admin Cards
    const adminStatCards = [
        {
            title: "Users",
            value: stats.total_users || 0,
            description: "Total registered users",
            icon: Users,
            className: "text-blue-600",
            bgClassName: "bg-blue-50",
        },
        {
            title: "Forms",
            value: stats.total_forms || 0,
            description: "Active templates",
            icon: Layout,
            className: "text-indigo-600",
            bgClassName: "bg-indigo-50",
        },
        {
            title: "Total Submissions",
            value: stats.total_submissions || 0,
            description: "All time records",
            icon: FileStack,
            className: "text-purple-600",
            bgClassName: "bg-purple-50",
        },
        {
            title: "Pending Reviews",
            value: stats.global_pending_approvals || 0,
            description: "Global waiting approval",
            icon: Clock,
            className: "text-orange-600",
            bgClassName: "bg-orange-50",
        },
    ];

    const displayStats = isSuperAdmin ? adminStatCards : userStatCards;

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Dashboard</h2>}
            showSidebar={true}
        >
            <Head title="Dashboard" />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                <div className="space-y-8">
                    {/* Welcome Section */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                        <div className="min-w-0">
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-gray-900 truncate">Welcome, {auth.user.name}</h1>
                            <p className="text-sm sm:text-base text-muted-foreground mt-0.5 sm:mt-1">
                                {isSuperAdmin
                                    ? "System overview and platform activity."
                                    : "Here's what's happening today."}
                            </p>
                        </div>
                        {!isSuperAdmin && (
                            <Button asChild size="sm" className="w-full sm:w-auto">
                                <Link href={route('user.forms.index')}>
                                    <Plus className="mr-2 h-4 w-4" /> New Submission
                                </Link>
                            </Button>
                        )}
                    </div>

                    {/* Stats Grid - Horizontal scroll on mobile */}
                    <div className="-mx-4 sm:mx-0">
                        <div className="flex gap-3 overflow-x-auto px-4 sm:px-0 pb-2 sm:pb-0 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 lg:gap-6 sm:overflow-visible scrollbar-hide [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                            {displayStats.map((stat, index) => (
                                <Card key={index} className="border-slate-200 shadow-sm hover:shadow-md transition-shadow min-w-[calc(100%-2rem)] sm:min-w-0 snap-center shrink-0 sm:shrink relative overflow-hidden">
                                    {/* Background icon for mobile */}
                                    <div className={`absolute -right-4 -bottom-4 sm:hidden ${stat.className} opacity-10`}>
                                        <stat.icon className="h-28 w-28" />
                                    </div>
                                    <CardHeader className="flex flex-row items-center justify-between pb-1.5 sm:pb-2 space-y-0 p-4 sm:p-4 lg:p-6 relative z-10">
                                        <CardTitle className="text-sm sm:text-sm font-medium text-muted-foreground">
                                            {stat.title}
                                        </CardTitle>
                                        {/* Icon only visible on desktop */}
                                        <div className={`hidden sm:flex h-8 w-8 rounded-lg items-center justify-center ${stat.bgClassName} ${stat.className}`}>
                                            <stat.icon className="h-4 w-4" />
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-4 pb-6 pt-0 sm:p-4 sm:pt-0 lg:p-6 lg:pt-0 relative z-10">
                                        <div className="text-3xl sm:text-xl lg:text-2xl font-bold">{stat.value}</div>
                                        <p className="text-sm sm:text-xs text-muted-foreground mt-2 sm:mt-1 line-clamp-1">{stat.description}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>

                    {/* Dashboard Content */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* LEFT COLUMN (2/3) */}
                        <div className="lg:col-span-2 space-y-6">
                            {isSuperAdmin ? (
                                <Card>
                                    <CardHeader className="pb-4">
                                        <div className="flex items-center gap-2">
                                            <Activity className="h-5 w-5 text-primary" />
                                            <CardTitle>System Activity</CardTitle>
                                        </div>
                                        <CardDescription>Recent actions across the platform</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-6">
                                            {activities.length > 0 ? (
                                                <div className="relative border-l border-gray-200 ml-3 space-y-6">
                                                    {visibleActivities.map((log) => (
                                                        <div key={log.id} className="relative pl-6">
                                                            <span className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${log.action === 'created' ? 'bg-blue-500' :
                                                                log.action === 'approved' ? 'bg-green-500' :
                                                                    log.action === 'rejected' ? 'bg-red-500' : 'bg-gray-400'
                                                                }`} />
                                                            <div className="flex flex-col gap-1">
                                                                <div className="flex items-center justify-between">
                                                                    <p className="text-sm font-medium text-gray-900">
                                                                        {log.user?.name || "Unknown User"}
                                                                    </p>
                                                                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                                                                        {format(new Date(log.created_at), 'MMM d, h:mm a')}
                                                                    </span>
                                                                </div>
                                                                <div className="text-sm text-gray-600">
                                                                    {(() => {
                                                                        const notePrefix = "Note: ";
                                                                        if (log.description.includes(notePrefix) && (log.description.includes('<p>') || log.description.includes('<strong>'))) {
                                                                            const parts = log.description.split(notePrefix);
                                                                            return (
                                                                                <>
                                                                                    {parts[0]}{notePrefix}
                                                                                    <div
                                                                                        className="prose prose-sm max-w-none mt-1 bg-gray-50 p-2 rounded [&_p]:m-0"
                                                                                        dangerouslySetInnerHTML={{ __html: parts.slice(1).join(notePrefix) }}
                                                                                    />
                                                                                </>
                                                                            );
                                                                        }
                                                                        return log.description;
                                                                    })()}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-center py-8 text-gray-500 text-sm">
                                                    No recent activity recorded.
                                                </div>
                                            )}

                                            {activities.length > INITIAL_ACTIVITY_COUNT && (
                                                <div className="pt-2 flex justify-center">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setShowAllActivities(!showAllActivities)}
                                                        className="text-muted-foreground hover:text-primary"
                                                    >
                                                        {showAllActivities ? (
                                                            <>
                                                                Show Less <ChevronUp className="ml-2 h-4 w-4" />
                                                            </>
                                                        ) : (
                                                            <>
                                                                See More <ChevronDown className="ml-2 h-4 w-4" />
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ) : (
                                // Regular User Shortcuts
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Quick Actions</CardTitle>
                                        <CardDescription>Common tasks you might want to perform.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="grid gap-4">
                                        <Link href={route('user.forms.index', { tab: 'forms' })} className="flex items-center justify-between p-4 rounded-lg border hover:bg-slate-50 transition-colors group">
                                            <div className="flex items-center gap-4">
                                                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                                                    <Plus className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <h4 className="font-medium">Create New Request</h4>
                                                    <p className="text-sm text-muted-foreground">Browse available forms and submit</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                        </Link>

                                        <Link href={route('user.forms.index', { tab: 'approvals' })} className="flex items-center justify-between p-4 rounded-lg border hover:bg-slate-50 transition-colors group">
                                            <div className="flex items-center gap-4">
                                                <div className="h-10 w-10 rounded-lg bg-warning/10 text-warning flex items-center justify-center">
                                                    <CheckCircle2 className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <h4 className="font-medium">Review Pending Approvals</h4>
                                                    <p className="text-sm text-muted-foreground">Check documents waiting for you</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                        </Link>
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                        {/* RIGHT COLUMN (1/3) */}
                        <div className="lg:col-span-1 space-y-6">
                            {isSuperAdmin && storage ? (
                                <Card>
                                    <CardHeader>
                                        <div className="flex items-center gap-2">
                                            <svg
                                                viewBox="0 0 24 24"
                                                className="h-5 w-5 text-primary fill-current"
                                                xmlns="http://www.w3.org/2000/svg"
                                            >
                                                <path d="M7.71,3.5L1.15,15L4.58,21L11.13,9.5M9.73,15L6.3,21H19.42L22.85,15M22.28,14L15.42,2H8.58L8.57,2L15.43,14H22.28Z" />
                                            </svg>
                                            <CardTitle>Google Drive Storage</CardTitle>
                                        </div>
                                        <CardDescription>Estimated space available for uploads</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-sm">
                                                <span className={cn(
                                                    "font-medium",
                                                    storage.percentage > 90 ? "text-destructive" :
                                                        storage.percentage > 70 ? "text-yellow-600" : "text-foreground"
                                                )}>
                                                    Using {storage.percentage}%
                                                </span>
                                                <span className="text-muted-foreground">{storage.used_human} of {storage.total_human}</span>
                                            </div>
                                            <Progress
                                                value={storage.percentage}
                                                className="h-2"
                                                indicatorClassName={cn(
                                                    storage.percentage > 90 ? "bg-destructive" :
                                                        storage.percentage > 70 ? "bg-yellow-500" : "bg-primary"
                                                )}
                                            />
                                        </div>

                                        <div className="pt-2">
                                            <Button asChild variant="outline" size="sm" className="w-full">
                                                <Link href={route('admin.settings.index')}>
                                                    Manage Storage Credentials
                                                </Link>
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ) : (
                                <Card className="flex items-center justify-center border-dashed bg-slate-50/50 min-h-[200px]">
                                    <div className="text-center p-6">
                                        <Activity className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
                                        <h3 className="font-medium text-muted-foreground"> {isSuperAdmin ? "System Health" : "Recent Activity"}</h3>
                                        <p className="text-sm text-muted-foreground/80">Coming soon in next update</p>
                                    </div>
                                </Card>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
