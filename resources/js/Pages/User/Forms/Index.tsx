import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, Link, Deferred } from '@inertiajs/react';
import { PageProps, PaginatedData } from '@/types';
import { Form, Submission, IncomingApproval } from '@/types/forms';
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { Skeleton } from '@/Components/ui/skeleton';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/Components/ui/tabs';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import { ButtonGroup } from "@/Components/ui/button-group";
import { Search, Filter, LayoutGrid, List, Settings2 } from 'lucide-react';

// Import Partials
import AvailableFormsList from './Partials/AvailableFormsList';
import MySubmissionsList from './Partials/MySubmissionsList';
import IncomingApprovalsList from './Partials/IncomingApprovalsList';
import ApprovalHistoryList from './Partials/ApprovalHistoryList';

interface FilterProps {
    search?: string;
    status?: string;
    tab?: string;
}

const ListSkeleton = () => (
    <div className="space-y-4">
        {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col space-y-3 p-4 border rounded-xl bg-white shadow-sm">
                <div className="flex justify-between items-start">
                    <Skeleton className="h-6 w-1/3" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <div className="flex gap-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-24" />
                </div>
            </div>
        ))}
    </div>
);

export default function FormsIndex({ auth, forms, mySubmissions, incomingApprovals, approvalHistory, filters }: PageProps<{
    forms: Form[],
    mySubmissions?: PaginatedData<Submission>,
    incomingApprovals?: PaginatedData<IncomingApproval>,
    approvalHistory?: PaginatedData<any>,
    filters: FilterProps;
}>) {
    // Control Tabs via URL
    const [activeTab, setActiveTab] = useState(filters.tab || 'forms');
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [viewType, setViewType] = useState<'grid' | 'list'>('grid');
    const prevSearchRef = useRef(filters.search || '');
    const latestFilterStateRef = useRef({ activeTab, statusFilter });
    latestFilterStateRef.current = { activeTab, statusFilter };

    // Sync only when navigating externally to a different tab
    useEffect(() => {
        if (filters.tab && filters.tab !== activeTab) {
            const nextSearch = filters.search || '';
            prevSearchRef.current = nextSearch;
            setActiveTab(filters.tab);
            setSearch(nextSearch);
            setStatusFilter(filters.status || 'all');
        }
    }, [filters.tab]);

    // Debounce Search (only runs when user actually changes search text)
    useEffect(() => {
        if (search === prevSearchRef.current) {
            return;
        }

        const timeoutId = setTimeout(() => {
            prevSearchRef.current = search;
            const { activeTab: tab, statusFilter: status } = latestFilterStateRef.current;
            const query: Record<string, string> = { tab };
            if (search.trim() !== '') {
                query.search = search;
            }
            if (status && status !== 'all') {
                query.status = status;
            }

            router.get(route('user.forms.index'), query, {
                preserveState: true,
                replace: true,
                preserveScroll: true,
            });
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [search]);

    // Handle Status Change
    const handleStatusChange = (val: string) => {
        setStatusFilter(val);
        const query: Record<string, string> = { tab: activeTab };
        if (search.trim() !== '') {
            query.search = search;
        }
        if (val && val !== 'all') {
            query.status = val;
        }

        router.get(route('user.forms.index'), query, {
            preserveState: true,
            replace: true,
            preserveScroll: true,
        });
    };

    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const removeStart = router.on('start', () => setIsLoading(true));
        const removeFinish = router.on('finish', () => setIsLoading(false));
        return () => {
            removeStart();
            removeFinish();
        };
    }, []);

    // Handle Tab Change
    const handleTabChange = (val: string) => {
        setActiveTab(val);
        prevSearchRef.current = '';
        setSearch('');
        setStatusFilter('all');

        router.get(route('user.forms.index'), {
            tab: val
        }, { preserveState: true, replace: true, preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between w-full">
                    <h2 className="font-semibold text-lg sm:text-xl text-gray-800 leading-tight truncate">Forms & Approvals</h2>
                    {/* Manage Forms button for superadmin/archiver */}
                    {(auth.user.role?.key === 'superadmin' || auth.user.role?.key === 'archiver') && (
                        <Button variant="ghost" size="sm" className="h-8 gap-1 text-muted-foreground hover:bg-primary/10 hover:text-primary" asChild>
                            <Link href={route('admin.forms.index')}>
                                <Settings2 className="h-4 w-4" />
                                <span className="hidden sm:inline">Manage Forms</span>
                            </Link>
                        </Button>
                    )}
                </div>
            }
            showSidebar={true}
        >
            <Head title="Forms & Approvals" />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                <div className="space-y-8">

                    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
                        <div className="flex flex-col gap-4 mb-6">
                            {/* Tabs with horizontal scroll on mobile */}
                            <div className="-mx-4 sm:mx-0 border-b border-gray-200">
                                <div className="overflow-x-auto scrollbar-hide [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                                    <TabsList className="bg-transparent p-0 h-auto justify-start border-b-0 w-max sm:w-auto px-4 sm:px-0">
                                        <TabsTrigger
                                            value="forms"
                                            className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 sm:px-4 py-3 font-medium text-sm text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors whitespace-nowrap"
                                        >
                                            Forms
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="my-submissions"
                                            className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 sm:px-4 py-3 font-medium text-sm text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors whitespace-nowrap"
                                        >
                                            Submissions
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="approvals"
                                            className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 sm:px-4 py-3 font-medium text-sm text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors whitespace-nowrap"
                                        >
                                            Approvals
                                            {incomingApprovals ? (
                                                incomingApprovals.total > 0 && (
                                                    <Badge variant="secondary" className="ml-1.5 h-5 min-w-[20px] px-1.5 flex items-center justify-center rounded-full text-[10px] text-white">
                                                        {incomingApprovals.total}
                                                    </Badge>
                                                )
                                            ) : (
                                                <Skeleton className="ml-1.5 h-4 w-4 rounded-full" />
                                            )}
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="history"
                                            className="rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 sm:px-4 py-3 font-medium text-sm text-gray-500 hover:text-primary data-[state=active]:text-primary transition-colors whitespace-nowrap"
                                        >
                                            History
                                        </TabsTrigger>
                                    </TabsList>
                                </div>
                            </div>

                            {/* Search, Filters, and View Toggle */}
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative flex-1 min-w-[150px] sm:flex-none sm:w-64">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search..."
                                        className="pl-9 bg-white focus-visible:ring-primary focus-visible:border-primary"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                                {(activeTab === 'my-submissions' || activeTab === 'history') && (
                                    <Select value={statusFilter} onValueChange={handleStatusChange}>
                                        <SelectTrigger className="w-[120px] sm:w-[140px] bg-white focus:ring-primary focus:border-primary">
                                            <div className="flex items-center gap-2">
                                                <Filter className="h-4 w-4 text-muted-foreground" />
                                                <SelectValue placeholder="Status" />
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Status</SelectItem>
                                            {activeTab === 'my-submissions' && (
                                                <SelectItem value="pending">Pending</SelectItem>
                                            )}
                                            <SelectItem value="approved">Approved</SelectItem>
                                            <SelectItem value="returned">Returned</SelectItem>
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

                        {/* --- Tab Content --- */}
                        <TabsContent value="forms" className="space-y-4 outline-none">
                            <AvailableFormsList forms={forms} isLoading={isLoading} viewType={viewType} />
                        </TabsContent>

                        <TabsContent value="my-submissions" className="space-y-4 outline-none">
                            <Deferred data="mySubmissions" fallback={<ListSkeleton />}>
                                {mySubmissions && <MySubmissionsList submissions={mySubmissions} />}
                            </Deferred>
                        </TabsContent>

                        <TabsContent value="approvals" className="space-y-4 outline-none">
                            <Deferred data="incomingApprovals" fallback={<ListSkeleton />}>
                                {incomingApprovals && <IncomingApprovalsList approvals={incomingApprovals} />}
                            </Deferred>
                        </TabsContent>

                        <TabsContent value="history" className="space-y-4 outline-none">
                            <Deferred data="approvalHistory" fallback={<ListSkeleton />}>
                                {approvalHistory && <ApprovalHistoryList history={approvalHistory} />}
                            </Deferred>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </AuthenticatedLayout >
    );
}
