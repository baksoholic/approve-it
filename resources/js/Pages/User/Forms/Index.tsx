import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm, router } from '@inertiajs/react'; // Add router
import { PageProps, PaginatedData } from '@/types';
import { Form, Submission, IncomingApproval } from '@/types/forms';
import { useState, useCallback, useEffect } from 'react'; // Add hooks
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Badge } from '@/Components/ui/badge';
import Pagination from '@/Components/Pagination'; // Import Pagination
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/Components/ui/card';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/Components/ui/tabs';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select'; // Import Select
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/Components/ui/tooltip";
import { ButtonGroup } from "@/Components/ui/button-group";
import { CheckCircle2, Clock, FileText, XCircle, Search, Filter, Eye, Check, X, Inbox, History, Send, LayoutGrid, List, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { debounce } from 'lodash';
import { EmptyState } from '@/Components/ui/empty-state';

interface FilterProps {
    search?: string;
    status?: string;
    tab?: string;
}

export default function FormsIndex({ auth, forms, mySubmissions, incomingApprovals, approvalHistory, filters }: PageProps<{
    forms: Form[],
    mySubmissions: PaginatedData<Submission>,
    incomingApprovals: PaginatedData<IncomingApproval>,
    approvalHistory: PaginatedData<any>, // Defining loosely for now, or could define interface
    filters: FilterProps;
}>) {
    const [selectedApproval, setSelectedApproval] = useState<IncomingApproval | null>(null);
    const { data, setData, patch, processing, reset } = useForm({
        status: 'approved',
        note: '',
    });

    // Control Tabs via URL
    const [activeTab, setActiveTab] = useState(filters.tab || 'forms');
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [viewType, setViewType] = useState<'grid' | 'list'>('grid');

    // Debounce Search
    // We cannot use lodash debounce easily inside component without useRef or useCallback properly
    // Let's use a simple useEffect for debounce
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (search !== (filters.search || '')) {
                router.get(route('user.forms.index'), {
                    tab: activeTab,
                    search: search,
                    status: statusFilter
                }, { preserveState: true, replace: true, preserveScroll: true });
            }
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [search]);

    // Handle Status Change
    const handleStatusChange = (val: string) => {
        setStatusFilter(val);
        router.get(route('user.forms.index'), {
            tab: activeTab,
            search: search,
            status: val
        }, { preserveState: true, replace: true, preserveScroll: true });
    }

    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const removeStart = router.on('start', () => setIsLoading(true));
        const removeFinish = router.on('finish', () => setIsLoading(false));
        return () => {
            removeStart();
            removeFinish();
        };
    }, []);;

    // Handle Tab Change
    const handleTabChange = (val: string) => {
        setActiveTab(val);
        // Reset filters when switching tabs? Maybe better UX to keep them separate but url structure is simple.
        // Let's reset search/status when switching tabs for clarity
        setSearch('');
        setStatusFilter('all');

        router.get(route('user.forms.index'), {
            tab: val
        }, { preserveState: true, replace: true, preserveScroll: true });
    };

    const openApprovalDialog = (approval: IncomingApproval, action: 'approved' | 'rejected') => {
        setSelectedApproval(approval);
        setData('status', action);
        setData('note', '');
    };

    const closeApprovalDialog = () => {
        setSelectedApproval(null);
        reset();
    };

    const submitApproval = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedApproval) return;

        patch(route('submissions.update-status', selectedApproval.submission.id), {
            onSuccess: () => closeApprovalDialog(),
        });
    };

    return (
        <AuthenticatedLayout
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Forms & Approvals</h2>}
            showSidebar={true}
        >
            <Head title="Forms & Approvals" />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                <div className="space-y-8">

                    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                            {/* Tabs with border */}
                            <div className="border-b border-gray-200 -mb-px">
                                <TabsList className="bg-transparent p-0 h-auto justify-start border-b-0 w-full sm:w-auto">
                                    <TabsTrigger
                                        value="forms"
                                        className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors"
                                    >
                                        Available Forms
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="my-submissions"
                                        className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors"
                                    >
                                        My Submissions
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="approvals"
                                        className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors"
                                    >
                                        Incoming Approvals
                                        {(incomingApprovals.total > 0) && (
                                            <Badge variant="secondary" className="ml-2 h-5 w-5 p-0 flex items-center justify-center rounded-full text-[10px] text-white">
                                                {incomingApprovals.total}
                                            </Badge>
                                        )}
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="history"
                                        className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 font-medium text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors"
                                    >
                                        History
                                    </TabsTrigger>
                                </TabsList>
                            </div>

                            {/* Search, Filters, and View Toggle - no border */}
                            <div className="flex items-center gap-2">
                                <div className="relative w-full sm:w-64">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search..."
                                        className="pl-9 bg-white focus-visible:ring-primary focus-visible:border-primary"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                                {activeTab !== 'forms' && (
                                    <Select value={statusFilter} onValueChange={handleStatusChange}>
                                        <SelectTrigger className="w-[140px] bg-white focus:ring-primary focus:border-primary">
                                            <div className="flex items-center gap-2">
                                                <Filter className="h-4 w-4 text-muted-foreground" />
                                                <SelectValue placeholder="Status" />
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Status</SelectItem>
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="approved">Approved</SelectItem>
                                            <SelectItem value="rejected">Rejected</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}

                                {/* View Toggle for Forms tab */}
                                {activeTab === 'forms' && (
                                    <ButtonGroup className="rounded-md">
                                        <Button
                                            onClick={() => setViewType('grid')}
                                            className="h-9 w-9 rounded-l-md rounded-r-none"
                                            variant={viewType === 'grid' ? 'default' : 'outline'}
                                        >
                                            <LayoutGrid className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            onClick={() => setViewType('list')}
                                            className="h-9 w-9 rounded-r-md rounded-l-none"
                                            variant={viewType === 'list' ? 'default' : 'outline'}
                                        >
                                            <List className="h-4 w-4" />
                                        </Button>
                                    </ButtonGroup>
                                )}
                            </div>
                        </div>

                        {/* --- Tab: Available Forms --- */}
                        <TabsContent value="forms" className="space-y-4 outline-none">
                            {isLoading ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {[...Array(6)].map((_, i) => (
                                        <Card key={i} className="flex flex-col h-full border-slate-200 overflow-hidden">
                                            <div className="h-48 bg-gray-100 animate-pulse" />
                                            <CardHeader>
                                                <div className="h-6 bg-gray-100 rounded w-3/4 animate-pulse mb-2" />
                                                <div className="h-4 bg-gray-100 rounded w-1/2 animate-pulse" />
                                            </CardHeader>
                                            <CardContent className="flex-grow">
                                                <div className="h-4 bg-gray-100 rounded w-full animate-pulse mb-2" />
                                                <div className="h-4 bg-gray-100 rounded w-2/3 animate-pulse" />
                                            </CardContent>
                                            <CardFooter className="pt-0">
                                                <div className="h-10 bg-gray-100 rounded w-full animate-pulse" />
                                            </CardFooter>
                                        </Card>
                                    ))}
                                </div>
                            ) : viewType === 'grid' ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {forms.map(form => (
                                        <Card key={form.id} className="group hover:shadow-md transition-all duration-200 border-slate-200 flex flex-col h-full">
                                            <CardHeader className="flex-1">
                                                <div className="h-10 w-10 rounded-lg bg-info/10 text-info-text flex items-center justify-center mb-3 group-hover:bg-info group-hover:text-info-foreground transition-colors">
                                                    <FileText className="h-5 w-5" />
                                                </div>
                                                <CardTitle className="text-lg">{form.name}</CardTitle>
                                                <CardDescription className="line-clamp-2">{form.description}</CardDescription>
                                            </CardHeader>
                                            <CardFooter className="mt-auto">
                                                <Button asChild className="w-full bg-primary hover:bg-primary/90">
                                                    <Link href={route('forms.show', form.id)}>
                                                        <Play className="ml-2 h-4 w-4" /> Start Application
                                                    </Link>
                                                </Button>
                                            </CardFooter>
                                        </Card>
                                    ))}
                                    {forms.length === 0 && (
                                        <div className="col-span-full border border-dashed rounded-xl bg-white">
                                            <EmptyState
                                                icon={FileText}
                                                title="No forms available"
                                                description="No forms match your search criteria. Try adjusting your filters."
                                            />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <Card>
                                    <CardContent className="p-0">
                                        <div className="divide-y divide-slate-100">
                                            {forms.map(form => (
                                                <div key={form.id} className="flex items-center justify-between p-4 hover:bg-slate-50/50 transition-colors">
                                                    <div className="flex items-center gap-4">
                                                        <div className="h-10 w-10 rounded-lg bg-info/10 text-info-text flex items-center justify-center shrink-0">
                                                            <FileText className="h-5 w-5" />
                                                        </div>
                                                        <div>
                                                            <h3 className="font-medium text-slate-900">{form.name}</h3>
                                                            {form.description && (
                                                                <p className="text-sm text-slate-500 line-clamp-1">{form.description}</p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <Button asChild size="sm" className="bg-primary hover:bg-primary/90">
                                                        <Link href={route('forms.show', form.id)}>
                                                            <Play className="ml-2 h-4 w-4" /> Start
                                                        </Link>
                                                    </Button>
                                                </div>
                                            ))}
                                            {forms.length === 0 && (
                                                <div className="border border-dashed rounded-xl bg-white m-4">
                                                    <EmptyState
                                                        icon={FileText}
                                                        title="No forms available"
                                                        description="No forms match your search criteria. Try adjusting your filters."
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>

                        {/* --- Tab: My Submissions --- */}
                        <TabsContent value="my-submissions" className="space-y-4 outline-none">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Submission History</CardTitle>
                                    <CardDescription>Track the status of your document requests.</CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                                    <th className="px-6 py-4">Form</th>
                                                    <th className="px-6 py-4">Date</th>
                                                    <th className="px-6 py-4">Status</th>
                                                    <th className="px-6 py-4">Approval Chain</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {mySubmissions.data.map(sub => (
                                                    <tr key={sub.id} className="hover:bg-muted/50 transition-colors">
                                                        <td className="px-6 py-4 font-medium text-foreground">
                                                            <Link href={route('submissions.show', [sub.id, { source: 'my-submissions' }])} className="hover:underline text-primary">
                                                                {sub.form?.name || 'Unknown Form'}
                                                            </Link>
                                                        </td>
                                                        <td className="px-6 py-4 text-slate-500">{new Date(sub.created_at).toLocaleDateString()}</td>
                                                        <td className="px-6 py-4">
                                                            <Badge variant={
                                                                sub.status === 'approved' ? 'default' :
                                                                    sub.status === 'rejected' ? 'destructive' : 'secondary'
                                                            } className={cn(
                                                                "capitalize shadow-none font-normal",
                                                                sub.status === 'approved' && "bg-success/15 text-success-text hover:bg-success/15 hover:text-success-text",
                                                                sub.status === 'rejected' && "bg-destructive/15 text-destructive-text hover:bg-destructive/15 hover:text-destructive-text",
                                                                sub.status === 'pending' && "bg-warning/15 text-warning-text hover:bg-warning/15 hover:text-warning-text"
                                                            )}>
                                                                {sub.status === 'approved' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                                                                {sub.status === 'rejected' && <XCircle className="mr-1 h-3 w-3" />}
                                                                {sub.status === 'pending' && <Clock className="mr-1 h-3 w-3" />}
                                                                {sub.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                {sub.approvals.map((app: any, idx: number) => (
                                                                    <div key={idx} className="group relative">
                                                                        <div className={cn(
                                                                            "h-2 w-8 rounded-full transition-all",
                                                                            app.status === 'approved' ? "bg-success" :
                                                                                app.status === 'rejected' ? "bg-destructive" : "bg-slate-300"
                                                                        )} />
                                                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 w-max bg-black text-white text-[10px] px-2 py-1 rounded">
                                                                            {app.user.name}: {app.status}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {mySubmissions.data.length === 0 && (
                                                    <tr>
                                                        <td colSpan={4} className="p-0">
                                                            <EmptyState
                                                                icon={Send}
                                                                title="No submissions found"
                                                                description="You haven't submitted any forms yet."
                                                                className="py-12"
                                                            />
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                                <CardFooter className="border-t p-4 flex justify-center">
                                    <Pagination links={mySubmissions.links} />
                                </CardFooter>
                            </Card>
                        </TabsContent>

                        {/* --- Tab: Incoming Approvals --- */}
                        <TabsContent value="approvals" className="space-y-4 outline-none">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Incoming Approvals</CardTitle>
                                    <CardDescription>Documents requiring your review and approval.</CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                                    <th className="px-6 py-4">Form</th>
                                                    <th className="px-6 py-4">Submitter</th>
                                                    <th className="px-6 py-4">Date</th>
                                                    <th className="pl-6 pr-8 py-4 text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {incomingApprovals.data.map((approval) => (
                                                    <tr key={approval.id} className="hover:bg-muted/50 transition-colors">
                                                        <td className="px-6 py-4 font-medium text-foreground">
                                                            <div className="flex items-center gap-2">
                                                                <Link href={route('submissions.show', [approval.submission.id, { source: 'approvals' }])} className="hover:underline text-primary">
                                                                    {approval.submission.form?.name || 'Unknown Form'}
                                                                </Link>
                                                                <Badge variant="outline" className="text-muted-foreground font-normal text-[10px]">
                                                                    #{approval.submission.id}
                                                                </Badge>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-slate-600">
                                                            {approval.submission.user.name}
                                                        </td>
                                                        <td className="px-6 py-4 text-slate-500">
                                                            {new Date(approval.submission.created_at).toLocaleString()}
                                                        </td>
                                                        <td className="pl-6 pr-8 py-4 text-right">
                                                            <div className="flex justify-end">
                                                                <div className="flex items-center rounded-md border bg-white shadow-sm">
                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>

                                                                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none rounded-l-md border-r hover:bg-muted text-muted-foreground" asChild>
                                                                                    <Link href={route('submissions.show', [approval.submission.id, { source: 'approvals' }])}>
                                                                                        <Eye className="h-4 w-4" />
                                                                                    </Link>
                                                                                </Button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                <p>View Details</p>
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>

                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>

                                                                                <Button variant="ghost" size="icon"
                                                                                    className="h-8 w-8 rounded-none border-r hover:bg-destructive/10 text-destructive hover:text-destructive-text"
                                                                                    onClick={() => openApprovalDialog(approval, 'rejected')}
                                                                                >
                                                                                    <X className="h-4 w-4" />
                                                                                </Button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                <p>Reject</p>
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>

                                                                    <TooltipProvider>
                                                                        <Tooltip>
                                                                            <TooltipTrigger asChild>

                                                                                <Button variant="ghost" size="icon"
                                                                                    className="h-8 w-8 rounded-none rounded-r-md hover:bg-success/10 text-success hover:text-success-text"
                                                                                    onClick={() => openApprovalDialog(approval, 'approved')}
                                                                                >
                                                                                    <Check className="h-4 w-4" />
                                                                                </Button>
                                                                            </TooltipTrigger>
                                                                            <TooltipContent>
                                                                                <p>Approve</p>
                                                                            </TooltipContent>
                                                                        </Tooltip>
                                                                    </TooltipProvider>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {incomingApprovals.data.length === 0 && (
                                                    <tr>
                                                        <td colSpan={4} className="p-0">
                                                            <EmptyState
                                                                icon={Inbox}
                                                                title="No pending approvals"
                                                                description="You have no documents waiting for your approval."
                                                                className="py-12"
                                                            />
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                                <CardFooter className="border-t p-4 flex justify-center">
                                    <Pagination links={incomingApprovals.links} />
                                </CardFooter>
                            </Card>
                        </TabsContent>

                        {/* --- Tab: Approval History --- */}
                        <TabsContent value="history" className="space-y-4 outline-none">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Approval History</CardTitle>
                                    <CardDescription>Records of documents you have approved or rejected.</CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                                    <th className="px-6 py-4">Form</th>
                                                    <th className="px-6 py-4">Submitter</th>
                                                    <th className="px-6 py-4">Action Date</th>
                                                    <th className="px-6 py-4">Your Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {approvalHistory.data.map((history: any) => (
                                                    <tr key={history.id} className="hover:bg-muted/50 transition-colors">
                                                        <td className="px-6 py-4 font-medium text-foreground">
                                                            <Link href={route('submissions.show', [history.submission.id, { source: 'history' }])} className="hover:underline text-primary">
                                                                {history.submission.form?.name || 'Unknown Form'}
                                                            </Link>
                                                            <div className="text-xs text-slate-500 mt-0.5">#{history.submission.id}</div>
                                                        </td>
                                                        <td className="px-6 py-4 text-slate-600">
                                                            {history.submission.user.name}
                                                        </td>
                                                        <td className="px-6 py-4 text-slate-500">
                                                            {new Date(history.updated_at).toLocaleString()}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <Badge variant={history.status === 'approved' ? 'default' : 'destructive'}
                                                                className={cn(
                                                                    "capitalize shadow-none font-normal",
                                                                    history.status === 'approved' && "bg-success/15 text-success-text hover:bg-success/15",
                                                                    history.status === 'rejected' && "bg-destructive/15 text-destructive-text hover:bg-destructive/15"
                                                                )}>
                                                                {history.status === 'approved' ? (
                                                                    <CheckCircle2 className="mr-1 h-3 w-3" />
                                                                ) : (
                                                                    <XCircle className="mr-1 h-3 w-3" />
                                                                )}
                                                                {history.status}
                                                            </Badge>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {approvalHistory.data.length === 0 && (
                                                    <tr>
                                                        <td colSpan={4} className="p-0">
                                                            <EmptyState
                                                                icon={History}
                                                                title="No history found"
                                                                description="You haven't approved or rejected any documents yet."
                                                                className="py-12"
                                                            />
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                                <CardFooter className="border-t p-4 flex justify-center">
                                    <Pagination links={approvalHistory.links} />
                                </CardFooter>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>

            {/* Approval Dialog */}
            <Dialog open={!!selectedApproval} onOpenChange={(open) => !open && closeApprovalDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{data.status === 'approved' ? 'Approve' : 'Reject'} Submission</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to {data.status} this submission? You can add an optional note below.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitApproval} className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="note">Note / Comment</Label>
                            <Textarea
                                id="note"
                                value={data.note}
                                onChange={(e) => setData('note', e.target.value)}
                                placeholder="Add any improved remarks or rejection reasons..."
                                className="min-h-[100px] focus-visible:ring-primary focus-visible:border-primary"
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeApprovalDialog}>Cancel</Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                variant={data.status === 'approved' ? 'default' : 'destructive'}
                                className={data.status === 'approved' ? 'bg-primary hover:bg-primary/90' : ''}
                            >
                                Confirm {data.status === 'approved' ? 'Approval' : 'Rejection'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout >
    );
}
