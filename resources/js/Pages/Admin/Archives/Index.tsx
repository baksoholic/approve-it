import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { PageProps, PaginatedData } from '@/types';
import { Form, Submission } from '@/types/forms';
import { Badge } from '@/Components/ui/badge';
import { SubmissionStatusBadge } from '@/Components/SubmissionStatusBadge';
import Pagination from '@/Components/Pagination';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Eye, Search, Filter, FileText, Calendar as CalendarIcon, Archive, ArchiveRestore } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select"
import { EmptyState } from '@/Components/ui/empty-state';
import { useState, useEffect } from 'react';
import { useDebounce } from 'use-debounce';
import { Popover, PopoverContent, PopoverTrigger } from "@/Components/ui/popover";
import { Calendar } from "@/Components/ui/calendar";
import { format } from "date-fns";
import { Check } from "lucide-react";
import { toast } from 'sonner';


interface ArchivesProps extends PageProps {
    submissions: PaginatedData<Submission>;
    forms: { id: number; name: string }[];

    filters: {
        search?: string;
        status?: string;
        form_id?: string;
        date?: string;
        archived?: string;
    };
}

export default function Archives({ auth, submissions, forms, filters }: ArchivesProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');
    const [formId, setFormId] = useState(filters.form_id || 'all');
    const [date, setDate] = useState(filters.date || '');
    const [archived, setArchived] = useState(filters.archived || 'all');


    // Debounce search
    const [debouncedSearch] = useDebounce(search, 500);

    // Effect to trigger reload on filter changes
    useEffect(() => {
        // Prevent initial double load if nothing changed
        if (
            debouncedSearch === (filters.search || '') &&
            (status === (filters.status || 'all')) &&
            (formId === (filters.form_id || 'all')) &&
            (date === (filters.date || '')) &&
            (archived === (filters.archived || 'all'))
        ) {
            return;
        }

        const query: any = {};
        if (debouncedSearch) query.search = debouncedSearch;
        if (status && status !== 'all') query.status = status;
        if (formId && formId !== 'all') query.form_id = formId;
        if (date) query.date = date;
        if (archived && archived !== 'all') query.archived = archived;

        router.get(route('admin.archives.index'), query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }, [debouncedSearch, status, formId, date, archived]);

    const resetFilters = () => {
        setSearch('');
        setStatus('all');
        setFormId('all');
        setDate('');
        setArchived('all');
    };

    const toggleArchive = (submissionId: number) => {
        router.patch(route('admin.archives.toggle', submissionId), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success('Status updated'),
            onError: () => toast.error('Failed to update status'),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                    Document Archives
                </h2>
            }
        >
            <Head title="Document Archives" />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">

                {/* Filters Section */}
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-4">
                        <CardTitle className="text-base font-medium flex items-center gap-2">
                            <Filter className="h-4 w-4" /> Filter Archives
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-muted-foreground">Search</label>
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search subject, name..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-9"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-muted-foreground">Status</label>
                                <Select value={status} onValueChange={setStatus}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Status</SelectItem>
                                        <SelectItem value="document_uploaded">Pending</SelectItem>
                                        <SelectItem value="pending">In Review</SelectItem>
                                        <SelectItem value="approved">Approved</SelectItem>
                                        <SelectItem value="rejected">Rejected</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-muted-foreground">Form</label>
                                <Select value={formId} onValueChange={setFormId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Forms" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Forms</SelectItem>
                                        {forms.map(f => (
                                            <SelectItem key={f.id} value={String(f.id)}>{f.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-muted-foreground">Submission Month</label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !date && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {date ? format(new Date(date), "MMMM yyyy") : <span>Select Month</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={date ? new Date(date) : undefined}
                                            onSelect={(d) => d && setDate(format(d, "yyyy-MM"))}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-muted-foreground">Archive Status</label>
                                <Select value={archived} onValueChange={setArchived}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All</SelectItem>
                                        <SelectItem value="yes">Archived</SelectItem>
                                        <SelectItem value="no">Unarchived</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        {(search || status !== 'all' || formId !== 'all' || date || archived !== 'all') && (
                            <div className="mt-4 flex justify-end">
                                <Button variant="ghost" onClick={resetFilters} size="sm" className="text-muted-foreground">
                                    Reset Filters
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Data Table Section */}
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <span>Submission List</span>
                            <span className="text-sm font-normal text-muted-foreground">
                                Total: {submissions.total} documents
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                        <th className="px-6 py-4">Submitter</th>
                                        <th className="px-6 py-4">Subject / Form</th>
                                        <th className="px-6 py-4">Submitted At</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {submissions.data.map(sub => (
                                        <tr key={sub.id} className={cn(
                                            "hover:bg-muted/50 transition-colors",
                                            sub.archived_at && "bg-gray-50/50"
                                        )}>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-slate-900">{sub.user?.name}</span>
                                                    <span className="text-xs text-slate-500">{sub.user?.email}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className={cn(
                                                            "font-medium text-slate-900",
                                                            sub.archived_at && "text-slate-500 line-through"
                                                        )}>
                                                            {sub.subject || 'No Subject'}
                                                        </span>
                                                        {sub.archived_at && (
                                                            <Badge variant="outline" className="text-[10px] bg-yellow-50 text-yellow-700 border-yellow-200">
                                                                Archived
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <FileText className="h-3 w-3" />
                                                        <span>{sub.form?.name}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500">
                                                {new Date(sub.created_at).toLocaleDateString()} <span className="text-xs text-slate-400">{new Date(sub.created_at).toLocaleTimeString()}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <SubmissionStatusBadge status={sub.status} />
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <Button variant="ghost" size="sm" asChild className="text-primary hover:bg-primary/10">
                                                    <Link href={`${route('submissions.show', sub.id)}?source=archives`}>
                                                        <Eye className="mr-2 h-4 w-4" /> View Details
                                                    </Link>
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => toggleArchive(sub.id)}
                                                    className={cn(
                                                        "ml-2",
                                                        sub.archived_at ? "text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50" : "text-slate-500 hover:text-slate-700"
                                                    )}
                                                    title={sub.archived_at ? "Unarchive" : "Archive"}
                                                >
                                                    {sub.archived_at ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                    {submissions.data.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="p-0">
                                                <EmptyState
                                                    icon={Search}
                                                    title="No documents found"
                                                    description="Try adjusting filters or search keywords."
                                                    className="py-12"
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                    {(submissions.links && submissions.links.length > 3) && (
                        <div className="border-t p-4 flex justify-center">
                            <Pagination links={submissions.links} />
                        </div>
                    )}
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
