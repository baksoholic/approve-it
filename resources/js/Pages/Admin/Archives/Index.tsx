import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { PageProps, PaginatedData } from '@/types';
import { Form, Submission } from '@/types/forms';
import { Badge } from '@/Components/ui/badge';
import { SubmissionStatusBadge } from '@/Components/SubmissionStatusBadge';
import Pagination from '@/Components/Pagination';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Eye, Search, Filter, FileText, Calendar as CalendarIcon, Archive, ArchiveRestore, Trash2, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Checkbox } from '@/Components/ui/checkbox';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/Components/ui/alert-dialog';
import { EmptyState } from '@/Components/ui/empty-state';
import { useState, useEffect, useMemo } from 'react';
import { useDebounce } from 'use-debounce';
import { Popover, PopoverContent, PopoverTrigger } from "@/Components/ui/popover";
import { Calendar } from "@/Components/ui/calendar";
import { format } from "date-fns";
import { Check } from "lucide-react";
import { toast } from 'sonner';
import { FileLinksMenu } from '@/Components/FileLinksMenu';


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
    const isSuperAdmin = auth.user.role?.key === 'superadmin';
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');
    const [formId, setFormId] = useState(filters.form_id || 'all');
    const [date, setDate] = useState(filters.date || '');
    const [archived, setArchived] = useState(filters.archived || 'all');
    const [showFilters, setShowFilters] = useState(false);

    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [deleteTargetIds, setDeleteTargetIds] = useState<number[] | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [forceTargetIds, setForceTargetIds] = useState<number[] | null>(null);

    const forceForm = useForm({
        submission_ids: [] as number[],
        reason: '',
        skip_processor: false,
    });

    const visibleIds = useMemo(() => submissions.data.map((s) => s.id), [submissions.data]);

    useEffect(() => {
        setSelectedIds([]);
    }, [submissions.data]);
    const allVisibleSelected =
        visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

    const completableSelectedIds = useMemo(
        () =>
            submissions.data
                .filter((s) => selectedIds.includes(s.id) && (s.status === 'pending' || s.status === 'returned'))
                .map((s) => s.id),
        [submissions.data, selectedIds]
    );

    const toggleSelectAll = (checked: boolean) => {
        setSelectedIds(checked ? visibleIds : []);
    };

    const toggleSelectOne = (id: number, checked: boolean) => {
        setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((item) => item !== id)));
    };

    const openForceCompleteDialog = (ids: number[]) => {
        setForceTargetIds(ids);
        forceForm.setData({
            submission_ids: ids,
            reason: '',
            skip_processor: false,
        });
        forceForm.clearErrors();
    };

    const closeForceCompleteDialog = () => {
        setForceTargetIds(null);
        forceForm.reset();
        forceForm.clearErrors();
    };

    const submitForceComplete = (e: React.FormEvent) => {
        e.preventDefault();
        if (!forceTargetIds || forceTargetIds.length === 0) return;
        if (forceForm.data.reason.trim().length < 3) {
            toast.error('Alasan penyelesaian wajib diisi (minimal 3 karakter).');
            return;
        }

        forceForm.post(route('admin.submissions.bulk-force-complete'), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Pengajuan terpilih berhasil ditandai selesai.');
                setSelectedIds((prev) => prev.filter((id) => !forceTargetIds.includes(id)));
                closeForceCompleteDialog();
            },
            onError: (errs) => {
                toast.error(errs.reason || 'Gagal menyelesaikan pengajuan.');
            },
        });
    };

    const confirmDelete = () => {
        if (!deleteTargetIds || deleteTargetIds.length === 0) return;
        setDeleting(true);

        if (deleteTargetIds.length === 1) {
            const targetId = deleteTargetIds[0];
            router.delete(route('admin.submissions.destroy', targetId), {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Pengajuan #${targetId} berhasil dihapus.`);
                    setSelectedIds((prev) => prev.filter((id) => id !== targetId));
                    setDeleteTargetIds(null);
                },
                onError: () => toast.error('Gagal menghapus pengajuan.'),
                onFinish: () => setDeleting(false),
            });
            return;
        }

        router.post(
            route('admin.submissions.bulk-delete'),
            { submission_ids: deleteTargetIds },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`${deleteTargetIds.length} pengajuan berhasil dihapus.`);
                    setSelectedIds((prev) => prev.filter((id) => !deleteTargetIds.includes(id)));
                    setDeleteTargetIds(null);
                },
                onError: () => toast.error('Gagal menghapus pengajuan terpilih.'),
                onFinish: () => setDeleting(false),
            }
        );
    };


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
                <h2 className="font-semibold text-lg sm:text-xl text-gray-800 leading-tight">
                    Document Archives
                </h2>
            }
        >
            <Head title="Document Archives" />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">

                {/* Filters Section */}
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="p-4 sm:pb-4">
                        <CardTitle className="text-sm sm:text-base font-medium flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Filter className="h-4 w-4" /> Filter Archives
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="md:hidden h-8 w-8 p-0"
                                onClick={() => setShowFilters(!showFilters)}
                            >
                                <Filter className={cn("h-4 w-4", showFilters ? "text-primary fill-primary" : "")} />
                                <span className="sr-only">Toggle filters</span>
                            </Button>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
                        <div className="space-y-4">
                            {/* Search always visible */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-muted-foreground hidden md:block">Search</label>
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

                            {/* Active Mobile Filters Badges - Only visible on mobile when filters are collapsed */}
                            {!showFilters && (status !== 'all' || formId !== 'all' || date || archived !== 'all') && (
                                <div className="flex flex-wrap gap-2 md:hidden">
                                    {status !== 'all' && (
                                        <Badge variant="secondary" className="bg-primary/10 text-primary border-0 rounded-sm font-normal">
                                            Status: {status === 'document_uploaded' ? 'Pending' : status === 'pending' ? 'In Review' : status.charAt(0).toUpperCase() + status.slice(1)}
                                        </Badge>
                                    )}
                                    {formId !== 'all' && (
                                        <Badge variant="secondary" className="bg-primary/10 text-primary border-0 rounded-sm font-normal">
                                            Form: {forms.find(f => String(f.id) === formId)?.name || 'Unknown'}
                                        </Badge>
                                    )}
                                    {date && (
                                        <Badge variant="secondary" className="bg-primary/10 text-primary border-0 rounded-sm font-normal">
                                            Month: {format(new Date(date), "MMM yyyy")}
                                        </Badge>
                                    )}
                                    {archived !== 'all' && (
                                        <Badge variant="secondary" className="bg-primary/10 text-primary border-0 rounded-sm font-normal">
                                            {archived === 'yes' ? 'Archived' : 'Unarchived'}
                                        </Badge>
                                    )}
                                </div>
                            )}

                            {/* Filters Grid - Hidden on Mobile unless toggled */}
                            <div className={cn(
                                "grid grid-cols-1 md:grid-cols-4 gap-4",
                                !showFilters && "hidden md:grid"
                            )}>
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
                                            <SelectItem value="returned">Returned</SelectItem>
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
                    <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-base sm:text-lg">
                            <span>Submission List</span>
                            <div className="flex flex-wrap items-center gap-2">
                                {isSuperAdmin && selectedIds.length > 0 && (
                                    <>
                                        {completableSelectedIds.length > 0 && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() => openForceCompleteDialog(completableSelectedIds)}
                                                className="bg-primary hover:bg-primary/90 text-white"
                                            >
                                                <ShieldCheck className="mr-1.5 h-4 w-4" />
                                                Selesaikan ({completableSelectedIds.length})
                                            </Button>
                                        )}
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="destructive"
                                            onClick={() => setDeleteTargetIds(selectedIds)}
                                        >
                                            <Trash2 className="mr-1.5 h-4 w-4" />
                                            Hapus ({selectedIds.length})
                                        </Button>
                                    </>
                                )}
                                <span className="text-xs sm:text-sm font-normal text-muted-foreground">
                                    {submissions.total} documents
                                </span>
                            </div>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {/* Mobile Card Layout */}
                        <div className="sm:hidden divide-y divide-slate-100">
                            {submissions.data.map(sub => (
                                <div key={sub.id} className={cn(
                                    "relative group border-b border-slate-100 last:border-0",
                                    sub.archived_at && "bg-gray-50/50"
                                )}>
                                    {isSuperAdmin && (
                                        <div className="absolute left-3 top-4 z-10">
                                            <Checkbox
                                                checked={selectedIds.includes(sub.id)}
                                                onCheckedChange={(checked) => toggleSelectOne(sub.id, checked === true)}
                                                aria-label={`Select submission ${sub.id}`}
                                            />
                                        </div>
                                    )}
                                    <Link
                                        href={`${route('submissions.show', sub.id)}?source=archives`}
                                        className={cn(
                                            "block p-3.5 pr-20 hover:bg-slate-50 active:bg-slate-100 transition-colors",
                                            isSuperAdmin && "pl-10"
                                        )}
                                    >
                                        <div className="flex flex-col gap-2">
                                            {/* Subject Line - Full Width */}
                                            <div className="flex items-center gap-2">
                                                <p className={cn(
                                                    "text-sm font-semibold text-slate-900 truncate flex-1",
                                                    sub.archived_at && "text-slate-500 line-through"
                                                )}>
                                                    {sub.subject || 'No Subject'}
                                                </p>
                                                {sub.archived_at && (
                                                    <Badge variant="outline" className="text-[10px] h-4 px-1.5 bg-yellow-50 text-yellow-700 border-yellow-200 shrink-0">
                                                        Archived
                                                    </Badge>
                                                )}
                                            </div>

                                            {/* Status Badge - Left Aligned */}
                                            <div className="flex items-center">
                                                <SubmissionStatusBadge status={sub.status} className="scale-90 origin-left" />
                                            </div>

                                            {/* User & Form Info */}
                                            <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                                                <span className="font-medium text-slate-700 shrink-0">{sub.user?.name}</span>
                                                <span className="text-slate-300">•</span>
                                                <FileText className="h-3 w-3 text-slate-400" />
                                                <span className="truncate text-slate-600">{sub.form?.name}</span>
                                            </div>

                                            {/* Date */}
                                            <p className="text-[10px] text-slate-400">
                                                {new Date(sub.created_at).toLocaleDateString('id-ID', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric'
                                                })}
                                            </p>
                                        </div>
                                    </Link>

                                    {/* Quick Actions: Open Drive, Toggle Archive & Superadmin Delete */}
                                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                                        <FileLinksMenu files={sub.file_links} variant="icon" />
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className={cn(
                                                "h-9 w-9 rounded-full",
                                                sub.archived_at
                                                    ? "text-yellow-600 hover:bg-yellow-50 hover:text-yellow-700"
                                                    : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                            )}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                toggleArchive(sub.id);
                                            }}
                                        >
                                            {sub.archived_at ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                                        </Button>
                                        {isSuperAdmin && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-9 w-9 rounded-full text-red-500 hover:bg-red-50 hover:text-red-700"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    setDeleteTargetIds([sub.id]);
                                                }}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {submissions.data.length === 0 && (
                                <EmptyState
                                    icon={Search}
                                    title="No documents found"
                                    description="Try adjusting filters or search keywords."
                                    className="py-12"
                                />
                            )}
                        </div>

                        {/* Desktop Table Layout */}
                        <div className="hidden sm:block overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                        {isSuperAdmin && (
                                            <th className="pl-6 pr-2 py-4 w-10">
                                                <Checkbox
                                                    checked={allVisibleSelected}
                                                    onCheckedChange={(checked) => toggleSelectAll(checked === true)}
                                                    disabled={visibleIds.length === 0}
                                                    aria-label="Select all visible submissions"
                                                />
                                            </th>
                                        )}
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
                                            {isSuperAdmin && (
                                                <td className="pl-6 pr-2 py-4">
                                                    <Checkbox
                                                        checked={selectedIds.includes(sub.id)}
                                                        onCheckedChange={(checked) => toggleSelectOne(sub.id, checked === true)}
                                                        aria-label={`Select submission ${sub.id}`}
                                                    />
                                                </td>
                                            )}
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
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    <FileLinksMenu files={sub.file_links} variant="button" />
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
                                                            sub.archived_at ? "text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50" : "text-slate-500 hover:text-slate-700"
                                                        )}
                                                        title={sub.archived_at ? "Unarchive" : "Archive"}
                                                    >
                                                        {sub.archived_at ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                                                    </Button>
                                                    {isSuperAdmin && (sub.status === 'pending' || sub.status === 'returned') && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => openForceCompleteDialog([sub.id])}
                                                            className="text-primary hover:text-primary hover:bg-primary/10"
                                                            title="Tandai Selesai (Superadmin)"
                                                        >
                                                            <ShieldCheck className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                    {isSuperAdmin && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => setDeleteTargetIds([sub.id])}
                                                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                                            title="Hapus Pengajuan (Superadmin)"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {submissions.data.length === 0 && (
                                        <tr>
                                            <td colSpan={isSuperAdmin ? 6 : 5} className="p-0">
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

            <Dialog open={!!forceTargetIds} onOpenChange={(open) => !open && closeForceCompleteDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tandai Approval Selesai (Superadmin)</DialogTitle>
                        <DialogDescription>
                            {forceTargetIds && forceTargetIds.length > 1
                                ? `${forceTargetIds.length} pengajuan (pending/returned) akan ditandai selesai (Approved) beserta sisa tahap approval-nya.`
                                : `Pengajuan #${forceTargetIds?.[0]} akan ditandai selesai (Approved) dan dicatat di Audit Trail.`}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitForceComplete} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label htmlFor="archive-force-reason">Alasan / Keterangan (Wajib)</Label>
                            <Textarea
                                id="archive-force-reason"
                                value={forceForm.data.reason}
                                onChange={(e) => forceForm.setData('reason', e.target.value)}
                                placeholder="Contoh: Pengajuan lama macet/approver sudah diganti, diselesaikan oleh Superadmin..."
                                className="min-h-[100px]"
                                required
                            />
                            {forceForm.errors.reason && (
                                <p className="text-xs text-destructive">{forceForm.errors.reason}</p>
                            )}
                        </div>

                        <div className="flex items-start space-x-2.5 rounded-lg border bg-slate-50 p-3">
                            <Checkbox
                                id="archive-skip-processor"
                                checked={forceForm.data.skip_processor}
                                onCheckedChange={(checked) => forceForm.setData('skip_processor', checked === true)}
                            />
                            <div className="grid gap-1 leading-none">
                                <label
                                    htmlFor="archive-skip-processor"
                                    className="text-xs sm:text-sm font-medium text-slate-800 cursor-pointer"
                                >
                                    Lewati antrean Admin Proses (jika form memiliki Processor)
                                </label>
                                <p className="text-[11px] text-muted-foreground">
                                    Centang jika dokumen lama ini tidak perlu masuk antrean Processing Queue.
                                </p>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeForceCompleteDialog}>
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={forceForm.processing}
                                className="bg-primary hover:bg-primary/90 text-white"
                            >
                                <ShieldCheck className="h-4 w-4 mr-1.5" />
                                Konfirmasi Selesai
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={!!deleteTargetIds} onOpenChange={(open) => !open && !deleting && setDeleteTargetIds(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Pengajuan Permanen?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleteTargetIds && deleteTargetIds.length > 1
                                ? `${deleteTargetIds.length} pengajuan terpilih beserta data form dan riwayat approval-nya akan dihapus permanen dari database. File di Google Drive tidak dihapus.`
                                : `Pengajuan #${deleteTargetIds?.[0]} beserta data form dan riwayat approval-nya akan dihapus permanen dari database. File di Google Drive tidak dihapus.`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AuthenticatedLayout>
    );
}
