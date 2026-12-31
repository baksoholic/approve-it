import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, Deferred } from '@inertiajs/react';
import { PageProps } from '@/types';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/Components/ui/avatar';
import { Skeleton } from '@/Components/ui/skeleton';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/Components/ui/card';
import { Progress } from '@/Components/ui/progress';
import {
    Activity,
    CheckCircle2,
    Clock,
    FileText,
    Plus,
    ChevronRight,
    Users,
    Layout,
    FileStack,
    ChevronDown,
    ChevronUp,
    AlertTriangle,
    Timer,
    ClipboardCheck,
} from 'lucide-react';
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
    pending_processing?: number;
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

interface OverdueApprovalItem {
    id: number;
    submission_id: number;
    subject: string;
    form_name: string;
    approval_type: 'sequential' | 'parallel';
    step_order: number;
    approver_id: number;
    approver_name: string;
    approver_avatar?: string | null;
    submitter_id: number;
    submitter_name: string;
    waiting_since: string;
    waiting_seconds: number;
    waiting_hours: number;
    waiting_human: string;
}

interface OverdueApprovalsData {
    summary: {
        total_active: number;
        over_24h: number;
        over_72h: number;
    };
    items: OverdueApprovalItem[];
}

interface ApproverAverageItem {
    user_id: number;
    name: string;
    email: string;
    avatar?: string | null;
    total_processed: number;
    approved_count: number;
    rejected_count: number;
    returned_count: number;
    pending_count: number;
    avg_seconds: number;
    avg_human: string;
    fastest_human: string;
    slowest_human: string;
}

interface DashboardProps extends PageProps {
    stats: Stats;
    activities: ActivityLog[];
    isSuperAdmin: boolean;
    isProcessor?: boolean;
    isGlobalViewer?: boolean;
    storage?: StorageQuota | null;
    overdueApprovals?: OverdueApprovalsData;
    approverAverages?: ApproverAverageItem[];
}

export default function Dashboard({
    auth,
    stats,
    activities = [],
    isSuperAdmin,
    isProcessor = false,
    isGlobalViewer = false,
    storage,
    overdueApprovals,
    approverAverages,
}: DashboardProps) {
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
            className: "text-amber-600",
            bgClassName: "bg-amber-50",
            topBarClass: "from-amber-400 to-orange-500",
        },
        {
            title: "My Active Requests",
            value: stats.my_pending_submissions || 0,
            description: "Your submissions in progress",
            icon: Activity,
            className: "text-primary",
            bgClassName: "bg-primary/10",
            topBarClass: "from-primary to-emerald-500",
        },
        {
            title: "Approved Requests",
            value: stats.my_approved_submissions || 0,
            description: "Your completed submissions",
            icon: CheckCircle2,
            className: "text-emerald-600",
            bgClassName: "bg-emerald-50",
            topBarClass: "from-emerald-500 to-teal-500",
        },
        {
            title: "Total Requests",
            value: stats.my_total_submissions || 0,
            description: "All time submissions",
            icon: FileText,
            className: "text-secondary",
            bgClassName: "bg-secondary/10",
            topBarClass: "from-secondary to-amber-500",
        },
    ];

    // Super Admin Cards
    const adminStatCards = [
        {
            title: "Users",
            value: stats.total_users || 0,
            description: "Total registered users",
            icon: Users,
            className: "text-primary",
            bgClassName: "bg-primary/10",
            topBarClass: "from-primary to-emerald-500",
        },
        {
            title: "Forms",
            value: stats.total_forms || 0,
            description: "Active templates",
            icon: Layout,
            className: "text-secondary",
            bgClassName: "bg-secondary/10",
            topBarClass: "from-secondary to-amber-500",
        },
        {
            title: "Total Submissions",
            value: stats.total_submissions || 0,
            description: "All time records",
            icon: FileStack,
            className: "text-emerald-600",
            bgClassName: "bg-emerald-50",
            topBarClass: "from-emerald-500 to-teal-500",
        },
        {
            title: "Pending Reviews",
            value: stats.global_pending_approvals || 0,
            description: "Global waiting approval",
            icon: Clock,
            className: "text-amber-600",
            bgClassName: "bg-amber-50",
            topBarClass: "from-amber-400 to-orange-500",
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
                                <Card
                                    key={index}
                                    className="border-slate-200/80 bg-white shadow-sm hover-lift min-w-[calc(100%-2rem)] sm:min-w-0 snap-center shrink-0 sm:shrink relative overflow-hidden"
                                >
                                    {/* Top 3px brand accent bar */}
                                    <div className={cn("absolute top-0 left-0 right-0 h-1 bg-gradient-to-r", stat.topBarClass)} />
                                    {/* Background icon for mobile */}
                                    <div className={`absolute -right-4 -bottom-4 sm:hidden ${stat.className} opacity-10`}>
                                        <stat.icon className="h-28 w-28" />
                                    </div>
                                    <CardHeader className="flex flex-row items-center justify-between pb-1.5 sm:pb-2 space-y-0 p-4 pt-5 sm:p-4 sm:pt-5 lg:p-6 lg:pt-6 relative z-10">
                                        <CardTitle className="text-sm sm:text-sm font-medium text-muted-foreground">
                                            {stat.title}
                                        </CardTitle>
                                        {/* Icon only visible on desktop */}
                                        <div className={`hidden sm:flex h-9 w-9 rounded-xl items-center justify-center ${stat.bgClassName} ${stat.className}`}>
                                            <stat.icon className="h-4 w-4" />
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-4 pb-6 pt-0 sm:p-4 sm:pt-0 lg:p-6 lg:pt-0 relative z-10">
                                        <div className="text-3xl sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900">{stat.value}</div>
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
                                                                    log.action === 'rejected' ? 'bg-red-500' :
                                                                        log.action === 'reverted' ? 'bg-amber-500' : 'bg-gray-400'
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
                                                                        const reasonPrefix = "Reason: ";
                                                                        if (log.description.includes(reasonPrefix)) {
                                                                            const parts = log.description.split(reasonPrefix);
                                                                            return (
                                                                                <>
                                                                                    <span>{parts[0].trim()}</span>
                                                                                    <div className="mt-1 bg-amber-50 border border-amber-200/80 text-amber-950 p-2 rounded text-xs">
                                                                                        <span className="font-semibold">Alasan: </span>
                                                                                        {parts.slice(1).join(reasonPrefix)}
                                                                                    </div>
                                                                                </>
                                                                            );
                                                                        }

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
                                <Card className="border-slate-200/80 shadow-sm">
                                    <CardHeader>
                                        <CardTitle>Quick Actions</CardTitle>
                                        <CardDescription>Akses cepat menu pengajuan dan persetujuan Anda.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <Link href={route('user.forms.index', { tab: 'forms' })} className="flex items-center justify-between p-4 rounded-xl border border-primary/20 bg-primary/5 hover:bg-primary/10 transition-all group">
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                <div className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm">
                                                    <Plus className="h-5 w-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-semibold text-sm text-slate-900 truncate">Buat Pengajuan</h4>
                                                    <p className="text-xs text-muted-foreground truncate">Pilih form yang tersedia</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-primary/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                                        </Link>

                                        <Link href={route('user.forms.index', { tab: 'approvals' })} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-amber-300 hover:bg-amber-50/40 transition-all group">
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                                    <CheckCircle2 className="h-5 w-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-semibold text-sm text-slate-900 truncate">Antrean Approval</h4>
                                                    <p className="text-xs text-muted-foreground truncate">Dokumen menunggu review</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-amber-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                                        </Link>

                                        <Link href={route('user.forms.index', { tab: 'my-submissions' })} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-primary/30 hover:bg-slate-50 transition-all group">
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                                                    <FileText className="h-5 w-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-semibold text-sm text-slate-900 truncate">Pengajuan Saya</h4>
                                                    <p className="text-xs text-muted-foreground truncate">Lacak progres pengajuan</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                        </Link>

                                        <Link href={route('user.forms.index', { tab: 'history' })} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-primary/30 hover:bg-slate-50 transition-all group">
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                <div className="h-10 w-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                                                    <Clock className="h-5 w-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-semibold text-sm text-slate-900 truncate">Riwayat Approval</h4>
                                                    <p className="text-xs text-muted-foreground truncate">Arsip keputusan Anda</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                        </Link>

                                        {isProcessor && (
                                            <Link href={route('admin.processing.index')} className="sm:col-span-2 flex items-center justify-between p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition-all group">
                                                <div className="flex items-center gap-3.5 min-w-0">
                                                    <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                                                        <ClipboardCheck className="h-5 w-5" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <h4 className="font-semibold text-sm text-emerald-950">Processing Queue</h4>
                                                            {(stats.pending_processing || 0) > 0 && (
                                                                <Badge className="bg-emerald-600 text-white text-[10px]">
                                                                    {stats.pending_processing} menunggu
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">Proses dokumen yang sudah disetujui pejabat</p>
                                                    </div>
                                                </div>
                                                <ChevronRight className="h-4 w-4 text-emerald-700 group-hover:translate-x-0.5 transition-transform shrink-0" />
                                            </Link>
                                        )}
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                        {/* RIGHT COLUMN (1/3) */}
                        <div className="lg:col-span-1 space-y-6">
                            {isSuperAdmin ? (
                                <Deferred
                                    data="storage"
                                    fallback={
                                        <Card>
                                            <CardHeader>
                                                <Skeleton className="h-5 w-40" />
                                                <Skeleton className="h-4 w-56" />
                                            </CardHeader>
                                            <CardContent className="space-y-3">
                                                <Skeleton className="h-4 w-full" />
                                                <Skeleton className="h-2 w-full" />
                                                <Skeleton className="h-9 w-full" />
                                            </CardContent>
                                        </Card>
                                    }
                                >
                                    {storage ? (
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
                                        <Card className="border-dashed bg-slate-50/50">
                                            <CardContent className="p-6 text-center text-sm text-muted-foreground">
                                                Google Drive quota unavailable.
                                            </CardContent>
                                        </Card>
                                    )}
                                </Deferred>
                            ) : (
                                <Card className="flex items-center justify-center border-dashed bg-slate-50/50 min-h-[200px]">
                                    <div className="text-center p-6">
                                        <Activity className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
                                        <h3 className="font-medium text-muted-foreground">Approval Insights</h3>
                                        <p className="text-sm text-muted-foreground/80">Track your pending & average response times below</p>
                                    </div>
                                </Card>
                            )}
                        </div>
                    </div>

                    {/* Bottleneck & Official Approval Turnaround Metrics */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* 1. Proses Approval Tertunda Lama */}
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <AlertTriangle className="h-5 w-5 text-amber-600" />
                                            <CardTitle className="text-base sm:text-lg">Approval Tertunda Lama</CardTitle>
                                        </div>
                                        <CardDescription className="mt-1">
                                            {isGlobalViewer
                                                ? "Antrean persetujuan aktif yang paling lama menunggu keputusan pejabat."
                                                : "Pengajuan atau persetujuan Anda yang paling lama menunggu proses."}
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Deferred
                                    data="overdueApprovals"
                                    fallback={
                                        <div className="space-y-3">
                                            <Skeleton className="h-8 w-full" />
                                            <Skeleton className="h-16 w-full" />
                                            <Skeleton className="h-16 w-full" />
                                        </div>
                                    }
                                >
                                    {overdueApprovals ? (
                                        <div className="space-y-4">
                                            <div className="flex flex-wrap gap-2">
                                                <Badge variant="outline" className="bg-slate-50 text-slate-700">
                                                    Aktif: {overdueApprovals.summary.total_active}
                                                </Badge>
                                                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                                                    &gt; 24 jam: {overdueApprovals.summary.over_24h}
                                                </Badge>
                                                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                                    &gt; 3 hari: {overdueApprovals.summary.over_72h}
                                                </Badge>
                                            </div>

                                            {overdueApprovals.items.length > 0 ? (
                                                <div className="divide-y divide-slate-100 border rounded-lg">
                                                    {overdueApprovals.items.map((item) => {
                                                        const severityClass =
                                                            item.waiting_hours >= 72
                                                                ? "bg-red-50 text-red-700 border-red-200"
                                                                : item.waiting_hours >= 24
                                                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                                                    : "bg-slate-100 text-slate-700 border-slate-200";

                                                        return (
                                                            <Link
                                                                key={item.id}
                                                                href={route('submissions.show', item.submission_id)}
                                                                className="flex items-start justify-between gap-3 p-3 hover:bg-slate-50 transition-colors"
                                                            >
                                                                <div className="min-w-0 flex-1 space-y-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <p className="text-sm font-medium text-gray-900 truncate">
                                                                            {item.subject}
                                                                        </p>
                                                                        <span className="text-[11px] text-muted-foreground shrink-0">
                                                                            #{item.submission_id}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-xs text-primary truncate">
                                                                        {item.form_name} • Step {item.step_order} ({item.approval_type})
                                                                    </p>
                                                                    <p className="text-xs text-slate-500 truncate">
                                                                        Menunggu: <span className="font-medium text-slate-700">{item.approver_name}</span> • Pemohon: {item.submitter_name}
                                                                    </p>
                                                                </div>
                                                                <Badge variant="outline" className={cn("shrink-0 text-xs font-medium", severityClass)}>
                                                                    <Clock className="h-3 w-3 mr-1" />
                                                                    {item.waiting_human}
                                                                </Badge>
                                                            </Link>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-lg">
                                                    Tidak ada approval aktif yang tertunda saat ini.
                                                </div>
                                            )}
                                        </div>
                                    ) : null}
                                </Deferred>
                            </CardContent>
                        </Card>

                        {/* 2. Rata-rata Waktu Approval per Pejabat */}
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-2">
                                    <Timer className="h-5 w-5 text-primary" />
                                    <CardTitle className="text-base sm:text-lg">
                                        {isGlobalViewer ? "Rata-rata Waktu Approval per Pejabat" : "Rata-rata Waktu Approval Anda"}
                                    </CardTitle>
                                </div>
                                <CardDescription>
                                    Dihitung dari pengajuan masuk / tahap sebelumnya hingga keputusan diberikan.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Deferred
                                    data="approverAverages"
                                    fallback={
                                        <div className="space-y-3">
                                            <Skeleton className="h-10 w-full" />
                                            <Skeleton className="h-12 w-full" />
                                            <Skeleton className="h-12 w-full" />
                                        </div>
                                    }
                                >
                                    {approverAverages && approverAverages.length > 0 ? (
                                        <div className="overflow-x-auto border rounded-lg">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="border-b bg-slate-50/70 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                                        <th className="px-4 py-3">Pejabat</th>
                                                        <th className="px-3 py-3 text-center">Diproses</th>
                                                        <th className="px-3 py-3 text-center">Pending</th>
                                                        <th className="px-4 py-3 text-right">Rata-rata</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {approverAverages.map((row) => (
                                                        <tr key={row.user_id} className="hover:bg-slate-50/60">
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center gap-2.5 min-w-0">
                                                                    <Avatar className="h-8 w-8 shrink-0">
                                                                        <AvatarImage
                                                                            src={row.avatar ? `/storage/${row.avatar}` : ''}
                                                                            alt={row.name}
                                                                        />
                                                                        <AvatarFallback className="text-xs">
                                                                            {row.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                                                        </AvatarFallback>
                                                                    </Avatar>
                                                                    <div className="min-w-0">
                                                                        <p className="font-medium text-gray-900 truncate">{row.name}</p>
                                                                        <p className="text-[11px] text-muted-foreground truncate">
                                                                            Min {row.fastest_human} • Max {row.slowest_human}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-3 text-center font-medium text-gray-800">
                                                                {row.total_processed}
                                                            </td>
                                                            <td className="px-3 py-3 text-center">
                                                                {row.pending_count > 0 ? (
                                                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
                                                                        {row.pending_count}
                                                                    </Badge>
                                                                ) : (
                                                                    <span className="text-xs text-muted-foreground">0</span>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-right">
                                                                <Badge variant="secondary" className="font-semibold">
                                                                    {row.avg_human}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-lg">
                                            Belum ada riwayat keputusan approval untuk dihitung.
                                        </div>
                                    )}
                                </Deferred>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
