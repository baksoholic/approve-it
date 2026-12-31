import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { PageProps, PaginatedData } from '@/types';
import { Submission } from '@/types/forms';
import { Badge } from '@/Components/ui/badge';
import Pagination from '@/Components/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { EmptyState } from '@/Components/ui/empty-state';
import { FileLinksMenu } from '@/Components/FileLinksMenu';
import { CheckCircle2, ClipboardCheck, Clock, Eye, FileText, Search, Undo, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDebounce } from 'use-debounce';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ProcessingProps extends PageProps {
    submissions: PaginatedData<Submission>;
    forms: { id: number; name: string }[];
    counts: {
        pending: number;
        completed: number;
        awaiting_approval: number;
    };
    filters: {
        search?: string;
        processing_status?: string;
        form_id?: string;
    };
}

interface ProcessingRowStatus {
    label: string;
    shortLabel: string;
    badgeClass: string;
    icon: 'check' | 'clock' | 'undo' | 'alert';
}

function getProcessingRowStatus(sub: Submission): ProcessingRowStatus {
    if (sub.status === 'pending') {
        return {
            label: 'Menunggu Approval',
            shortLabel: 'Menunggu Approval',
            badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
            icon: 'clock',
        };
    }

    if (sub.status === 'returned') {
        return {
            label: 'Dikembalikan (Approval)',
            shortLabel: 'Dikembalikan',
            badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
            icon: 'undo',
        };
    }

    if (sub.status === 'rejected') {
        return {
            label: 'Ditolak',
            shortLabel: 'Ditolak',
            badgeClass: 'bg-red-50 text-red-700 border-red-200',
            icon: 'alert',
        };
    }

    if (sub.processing_status === 'completed') {
        return {
            label: 'Selesai Diproses',
            shortLabel: 'Selesai',
            badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            icon: 'check',
        };
    }

    if (sub.processing_status === 'returned') {
        return {
            label: 'Dikembalikan',
            shortLabel: 'Dikembalikan',
            badgeClass: 'bg-red-50 text-red-700 border-red-200',
            icon: 'undo',
        };
    }

    return {
        label: 'Menunggu Proses',
        shortLabel: 'Menunggu Proses',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
        icon: 'clock',
    };
}

function renderStatusIcon(icon: ProcessingRowStatus['icon']) {
    switch (icon) {
        case 'check':
            return <CheckCircle2 className="h-3 w-3 mr-1" />;
        case 'undo':
            return <Undo className="h-3 w-3 mr-1" />;
        case 'alert':
            return <XCircle className="h-3 w-3 mr-1" />;
        default:
            return <Clock className="h-3 w-3 mr-1" />;
    }
}

export default function Index({ submissions, forms, counts, filters }: ProcessingProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [processingStatus, setProcessingStatus] = useState(filters.processing_status || 'pending');
    const [formId, setFormId] = useState(filters.form_id || 'all');
    const [debouncedSearch] = useDebounce(search, 400);

    const [activeTarget, setActiveTarget] = useState<{ submission: Submission; action: 'complete' | 'return' } | null>(null);
    const processForm = useForm({
        action: 'complete' as 'complete' | 'return',
        note: '',
    });

    useEffect(() => {
        if (
            debouncedSearch === (filters.search || '') &&
            processingStatus === (filters.processing_status || 'pending') &&
            formId === (filters.form_id || 'all')
        ) {
            return;
        }

        const query: Record<string, string> = {};
        if (debouncedSearch) query.search = debouncedSearch;
        if (processingStatus) query.processing_status = processingStatus;
        if (formId && formId !== 'all') query.form_id = formId;

        router.get(route('admin.processing.index'), query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }, [debouncedSearch, processingStatus, formId]);

    const openActionDialog = (submission: Submission, action: 'complete' | 'return') => {
        setActiveTarget({ submission, action });
        processForm.setData({ action, note: '' });
        processForm.clearErrors();
    };

    const closeActionDialog = () => {
        setActiveTarget(null);
        processForm.reset();
        processForm.clearErrors();
    };

    const submitProcess = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeTarget) return;

        if (activeTarget.action === 'return' && processForm.data.note.trim().length === 0) {
            toast.error('Alasan pengembalian wajib diisi.');
            return;
        }

        processForm.post(route('submissions.process', activeTarget.submission.id), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    activeTarget.action === 'complete'
                        ? 'Dokumen ditandai selesai diproses.'
                        : 'Dokumen dikembalikan ke pemohon.'
                );
                closeActionDialog();
            },
            onError: (errs) => {
                toast.error(errs.note || 'Gagal memproses dokumen.');
            },
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="font-semibold text-lg sm:text-xl text-gray-800 leading-tight">
                    Processing Queue
                </h2>
            }
        >
            <Head title="Processing Queue" />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
                {/* Summary Badges & Filters */}
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="p-4 sm:p-6 pb-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <ClipboardCheck className="h-5 w-5 text-emerald-600" />
                                <CardTitle className="text-base sm:text-lg">Tindak Lanjut Dokumen Disetujui</CardTitle>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                                    <Clock className="h-3 w-3 mr-1" /> Menunggu Proses: {counts.pending}
                                </Badge>
                                <Badge variant="outline" className="bg-slate-100 text-slate-700 border-slate-200">
                                    <Eye className="h-3 w-3 mr-1" /> Belum Disetujui: {counts.awaiting_approval}
                                </Badge>
                                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                    <CheckCircle2 className="h-3 w-3 mr-1" /> Selesai: {counts.completed}
                                </Badge>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Cari subject, pemohon, form, ID..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            <Select value={processingStatus} onValueChange={setProcessingStatus}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Status Proses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">Menunggu Diproses</SelectItem>
                                    <SelectItem value="awaiting_approval">Belum Disetujui (Lihat Saja)</SelectItem>
                                    <SelectItem value="completed">Sudah Diproses</SelectItem>
                                    <SelectItem value="all">Semua Status</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={formId} onValueChange={setFormId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Semua Form" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Form</SelectItem>
                                    {forms.map((f) => (
                                        <SelectItem key={f.id} value={String(f.id)}>
                                            {f.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {/* Submissions List */}
                <Card className="border-slate-200 shadow-sm">
                    <CardContent className="p-0">
                        {/* Mobile View */}
                        <div className="sm:hidden divide-y divide-slate-100">
                            {submissions.data.map((sub) => {
                                const rowStatus = getProcessingRowStatus(sub);
                                const canAct = sub.status === 'approved' && sub.processing_status === 'pending';

                                return (
                                    <div key={sub.id} className="p-4 space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold text-sm text-slate-900 truncate">
                                                    {sub.subject || 'No Subject'}
                                                </p>
                                                <p className="text-xs text-primary truncate">{sub.form?.name}</p>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    Pemohon: {sub.user?.name} • #{sub.id}
                                                </p>
                                            </div>
                                            <Badge variant="outline" className={cn('shrink-0 text-[10px]', rowStatus.badgeClass)}>
                                                {rowStatus.shortLabel}
                                            </Badge>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <FileLinksMenu files={sub.file_links} variant="icon" className="border" />
                                            <Button variant="outline" size="sm" className="flex-1" asChild>
                                                <Link href={`${route('submissions.show', sub.id)}?source=processing`}>
                                                    <Eye className="h-4 w-4 mr-1.5" /> Detail
                                                </Link>
                                            </Button>
                                            {canAct && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="text-amber-700 border-amber-200 hover:bg-amber-50"
                                                        onClick={() => openActionDialog(sub, 'return')}
                                                    >
                                                        <Undo className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                                        onClick={() => openActionDialog(sub, 'complete')}
                                                    >
                                                        <CheckCircle2 className="h-4 w-4 mr-1" /> Selesai
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                            {submissions.data.length === 0 && (
                                <EmptyState
                                    icon={ClipboardCheck}
                                    title="Tidak ada dokumen"
                                    description="Belum ada dokumen disetujui yang perlu diproses pada filter ini."
                                    className="py-12"
                                />
                            )}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden sm:block overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-slate-50/50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                        <th className="px-6 py-4">Pemohon</th>
                                        <th className="px-6 py-4">Subject / Form</th>
                                        <th className="px-6 py-4">Status Proses</th>
                                        <th className="px-6 py-4">Diproses Oleh</th>
                                        <th className="px-6 py-4 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {submissions.data.map((sub) => {
                                        const rowStatus = getProcessingRowStatus(sub);
                                        const canAct = sub.status === 'approved' && sub.processing_status === 'pending';

                                        return (
                                            <tr key={sub.id} className="hover:bg-muted/50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-slate-900">{sub.user?.name}</span>
                                                        <span className="text-xs text-slate-500">{sub.user?.email}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="font-medium text-slate-900">
                                                            {sub.subject || 'No Subject'}
                                                        </span>
                                                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                            <FileText className="h-3 w-3" />
                                                            <span>{sub.form?.name}</span>
                                                            <span>• #{sub.id}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <Badge variant="outline" className={cn('text-xs font-medium', rowStatus.badgeClass)}>
                                                        {renderStatusIcon(rowStatus.icon)}
                                                        {rowStatus.label}
                                                    </Badge>
                                                </td>
                                                <td className="px-6 py-4 text-xs text-slate-600">
                                                    {sub.processing_status === 'completed' && sub.processor ? (
                                                        <div>
                                                            <p className="font-medium text-slate-800">{sub.processor.name}</p>
                                                            {sub.processed_at && (
                                                                <p className="text-slate-400">
                                                                    {new Date(sub.processed_at).toLocaleString()}
                                                                </p>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span>{sub.form?.processor?.name || '-'}</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="inline-flex items-center justify-end gap-1.5">
                                                        <FileLinksMenu files={sub.file_links} variant="button" />
                                                        <Button variant="ghost" size="sm" asChild className="text-primary hover:bg-primary/10">
                                                            <Link href={`${route('submissions.show', sub.id)}?source=processing`}>
                                                                <Eye className="mr-1.5 h-4 w-4" /> Detail
                                                            </Link>
                                                        </Button>
                                                        {canAct && (
                                                            <>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() => openActionDialog(sub, 'return')}
                                                                    className="text-amber-700 border-amber-200 hover:bg-amber-50"
                                                                >
                                                                    <Undo className="mr-1 h-4 w-4" /> Kembalikan
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => openActionDialog(sub, 'complete')}
                                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                >
                                                                    <CheckCircle2 className="mr-1 h-4 w-4" /> Selesai
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {submissions.data.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="p-0">
                                                <EmptyState
                                                    icon={ClipboardCheck}
                                                    title="Tidak ada dokumen"
                                                    description="Belum ada dokumen disetujui yang perlu diproses pada filter ini."
                                                    className="py-12"
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                    {submissions.links && submissions.links.length > 3 && (
                        <div className="border-t p-4 flex justify-center">
                            <Pagination links={submissions.links} />
                        </div>
                    )}
                </Card>
            </div>

            <Dialog open={!!activeTarget} onOpenChange={(open) => !open && closeActionDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {activeTarget?.action === 'complete' ? 'Selesaikan Proses Dokumen' : 'Kembalikan Dokumen ke Pemohon'}
                        </DialogTitle>
                        <DialogDescription>
                            {activeTarget?.action === 'complete'
                                ? `Tandai pengajuan #${activeTarget?.submission.id} (${activeTarget?.submission.subject || 'No Subject'}) telah selesai diproses/dicairkan.`
                                : `Pengajuan #${activeTarget?.submission.id} akan dikembalikan ke pemohon untuk revisi dan perlu disetujui ulang setelah diperbaiki.`}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitProcess} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label htmlFor="process-note">
                                {activeTarget?.action === 'return' ? 'Alasan Pengembalian (Wajib)' : 'Catatan Proses / No. Referensi (Opsional)'}
                            </Label>
                            <Textarea
                                id="process-note"
                                value={processForm.data.note}
                                onChange={(e) => processForm.setData('note', e.target.value)}
                                placeholder={
                                    activeTarget?.action === 'return'
                                        ? 'Contoh: Nomor rekening tidak sesuai...'
                                        : 'Contoh: Sudah ditransfer / dicairkan tanggal ...'
                                }
                                className="min-h-[100px]"
                                required={activeTarget?.action === 'return'}
                            />
                            {processForm.errors.note && (
                                <p className="text-xs text-destructive">{processForm.errors.note}</p>
                            )}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeActionDialog}>
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={processForm.processing}
                                className={
                                    activeTarget?.action === 'complete'
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                        : 'bg-amber-600 hover:bg-amber-700 text-white'
                                }
                            >
                                {activeTarget?.action === 'complete' ? 'Konfirmasi Selesai' : 'Kembalikan Dokumen'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
