import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { PageProps, PaginatedData } from '@/types';
import { Form, Submission, IncomingApproval } from '@/types/forms';
import { useState, useEffect } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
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
import { Search, Filter, LayoutGrid, List } from 'lucide-react';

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

export default function FormsIndex({ auth, forms, mySubmissions, incomingApprovals, approvalHistory, filters }: PageProps<{
    forms: Form[],
    mySubmissions: PaginatedData<Submission>,
    incomingApprovals: PaginatedData<IncomingApproval>,
    approvalHistory: PaginatedData<any>,
    filters: FilterProps;
}>) {
    // Control Tabs via URL
    const [activeTab, setActiveTab] = useState(filters.tab || 'forms');
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [viewType, setViewType] = useState<'grid' | 'list'>('grid');

    // Debounce Search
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
        // Let's reset search/status when switching tabs for clarity
        setSearch('');
        setStatusFilter('all');

        router.get(route('user.forms.index'), {
            tab: val
        }, { preserveState: true, replace: true, preserveScroll: true });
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

                            {/* Search, Filters, and View Toggle */}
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

                        {/* --- Tab Content --- */}
                        <TabsContent value="forms" className="space-y-4 outline-none">
                            <AvailableFormsList forms={forms} isLoading={isLoading} viewType={viewType} />
                        </TabsContent>

                        <TabsContent value="my-submissions" className="space-y-4 outline-none">
                            <MySubmissionsList submissions={mySubmissions} />
                        </TabsContent>

                        <TabsContent value="approvals" className="space-y-4 outline-none">
                            <IncomingApprovalsList approvals={incomingApprovals} />
                        </TabsContent>

                        <TabsContent value="history" className="space-y-4 outline-none">
                            <ApprovalHistoryList history={approvalHistory} />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </AuthenticatedLayout >
    );
}
