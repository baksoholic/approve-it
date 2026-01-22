import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm, router } from '@inertiajs/react'; // Add router
import { PageProps } from '@/types';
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
import { CheckCircle2, Clock, FileText, XCircle, Search, Filter, Eye, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { debounce } from 'lodash'; // Use lodash debounce if available, or write custom

interface PaginatedData<T> {
    data: T[];
    links: {
        url: string | null;
        label: string;
        active: boolean;
    }[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
}

interface Form {
    id: number;
    name: string;
    description: string;
}

interface Submission {
    id: number;
    created_at: string;
    status: 'pending' | 'approved' | 'rejected';
    form: Form;
    approvals: any[];
}

interface IncomingApproval {
    id: number;
    submission: {
        id: number;
        user: { name: string };
        form: { name: string };
        created_at: string;
        values: { value: string; field: { label: string; type: string } }[];
    };
}

interface FilterProps {
    search?: string;
    status?: string;
    tab?: string;
}

export default function Dashboard({ auth, forms, mySubmissions, incomingApprovals, approvalHistory, filters }: PageProps<{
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

    // Debounce Search
    // We cannot use lodash debounce easily inside component without useRef or useCallback properly
    // Let's use a simple useEffect for debounce
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (search !== (filters.search || '')) {
                router.get(route('dashboard'), {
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
        router.get(route('dashboard'), {
            tab: activeTab,
            search: search,
            status: val
        }, { preserveState: true, replace: true, preserveScroll: true });
    };

    // Handle Tab Change
    const handleTabChange = (val: string) => {
        setActiveTab(val);
        // Reset filters when switching tabs? Maybe better UX to keep them separate but url structure is simple.
        // Let's reset search/status when switching tabs for clarity
        setSearch('');
        setStatusFilter('all');

        router.get(route('dashboard'), {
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
            header={<h2 className="font-semibold text-xl text-gray-800 leading-tight">Dashboard</h2>}
            showSidebar={true}
            noPadding={true}
        >
            <Head title="Dashboard" />

            <div className="flex-1 bg-slate-50/50 min-h-full">
                <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-muted-foreground mt-1">Welcome back, manage your forms and tasks here.</p>
                        </div>
                    </div>

                    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <TabsList className="bg-white border w-auto inline-flex h-10 p-1 rounded-lg">
                                <TabsTrigger value="forms" className="px-6 data-[state=active]:bg-slate-100 data-[state=active]:text-slate-900">Available Forms</TabsTrigger>
                                <TabsTrigger value="my-submissions" className="px-6 data-[state=active]:bg-slate-100 data-[state=active]:text-slate-900">My Submissions</TabsTrigger>
                                <TabsTrigger value="approvals" className="px-6 data-[state=active]:bg-slate-100 data-[state=active]:text-slate-900">
                                    Incoming Approvals
                                    {(incomingApprovals.total > 0) && (
                                        <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 flex items-center justify-center rounded-full text-[10px]">
                                            {incomingApprovals.total}
                                        </Badge>
                                    )}
                                </TabsTrigger>
                                <TabsTrigger value="history" className="px-6 data-[state=active]:bg-slate-100 data-[state=active]:text-slate-900">History</TabsTrigger>
                            </TabsList>

                            {/* Search and Filters Area */}
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <div className="relative w-full sm:w-64">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search..."
                                        className="pl-9 bg-white"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                                {activeTab !== 'forms' && (
                                    <Select value={statusFilter} onValueChange={handleStatusChange}>
                                        <SelectTrigger className="w-[140px] bg-white">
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
                            </div>
                        </div>

                        {/* --- Tab: Available Forms --- */}
                        <TabsContent value="forms" className="space-y-4 outline-none">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {forms.map(form => (
                                    <Card key={form.id} className="group hover:shadow-md transition-all duration-200 border-slate-200">
                                        <CardHeader>
                                            <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                                <FileText className="h-5 w-5" />
                                            </div>
                                            <CardTitle className="text-lg">{form.name}</CardTitle>
                                            <CardDescription className="line-clamp-2">{form.description}</CardDescription>
                                        </CardHeader>
                                        <CardFooter>
                                            <Button asChild className="w-full bg-slate-900 hover:bg-slate-800">
                                                <Link href={route('forms.show', form.id)}>Start Application</Link>
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                ))}
                                {forms.length === 0 && (
                                    <div className="col-span-full text-center py-12 text-muted-foreground bg-white rounded-xl border border-dashed">
                                        No forms available matching your search.
                                    </div>
                                )}
                            </div>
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
                                                    <tr key={sub.id} className="hover:bg-slate-50/30 transition-colors">
                                                        <td className="px-6 py-4 font-medium text-slate-900">
                                                            <Link href={route('submissions.show', sub.id)} className="hover:underline text-blue-600">
                                                                {sub.form.name}
                                                            </Link>
                                                        </td>
                                                        <td className="px-6 py-4 text-slate-500">{new Date(sub.created_at).toLocaleDateString()}</td>
                                                        <td className="px-6 py-4">
                                                            <Badge variant={
                                                                sub.status === 'approved' ? 'default' :
                                                                    sub.status === 'rejected' ? 'destructive' : 'secondary'
                                                            } className={cn(
                                                                "capitalize shadow-none font-normal",
                                                                sub.status === 'approved' && "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-700",
                                                                sub.status === 'rejected' && "bg-red-100 text-red-700 hover:bg-red-100 hover:text-red-700",
                                                                sub.status === 'pending' && "bg-amber-100 text-amber-700 hover:bg-amber-100 hover:text-amber-700"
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
                                                                            app.status === 'approved' ? "bg-emerald-500" :
                                                                                app.status === 'rejected' ? "bg-red-500" : "bg-slate-200"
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
                                                        <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground text-sm">
                                                            No submissions found.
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
                                                    <tr key={approval.id} className="hover:bg-slate-50/30 transition-colors">
                                                        <td className="px-6 py-4 font-medium text-slate-900">
                                                            <div className="flex items-center gap-2">
                                                                <Link href={route('submissions.show', approval.submission.id)} className="hover:underline text-blue-600">
                                                                    {approval.submission.form.name}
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
                                                                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none rounded-l-md border-r hover:bg-slate-50 text-slate-500" asChild>
                                                                                    <Link href={route('submissions.show', approval.submission.id)}>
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
                                                                                    className="h-8 w-8 rounded-none border-r hover:bg-red-50 text-red-500 hover:text-red-600"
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
                                                                                    className="h-8 w-8 rounded-none rounded-r-md hover:bg-emerald-50 text-emerald-500 hover:text-emerald-600"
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
                                                        <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground text-sm">
                                                            No pending approvals found.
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
                                                    <tr key={history.id} className="hover:bg-slate-50/30 transition-colors">
                                                        <td className="px-6 py-4 font-medium text-slate-900">
                                                            <Link href={route('submissions.show', history.submission.id)} className="hover:underline text-blue-600">
                                                                {history.submission.form.name}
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
                                                                    history.status === 'approved' && "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
                                                                    history.status === 'rejected' && "bg-red-100 text-red-700 hover:bg-red-100"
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
                                                        <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground text-sm">
                                                            No history found.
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
                                className="min-h-[100px]"
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeApprovalDialog}>Cancel</Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                variant={data.status === 'approved' ? 'default' : 'destructive'}
                                className={data.status === 'approved' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                            >
                                Confirm {data.status === 'approved' ? 'Approval' : 'Rejection'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
