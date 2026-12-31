import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { PageProps, PaginatedData } from '@/types';
import { Form, Submission } from '@/types/forms';
import { Badge } from '@/Components/ui/badge';
import Pagination from '@/Components/Pagination';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { CheckCircle2, Clock, XCircle, ArrowLeft, Eye, Mail, Search, ShieldCheck, Trash2, Undo } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Checkbox } from '@/Components/ui/checkbox';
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
import React from 'react';
import ApprovalChainItem from '@/Components/ApprovalChainItem';
import { FileLinksMenu } from '@/Components/FileLinksMenu';
import { toast } from 'sonner';

export default function Submissions({ auth, form, submissions, filters }: PageProps<{
    form: Form,
    submissions: PaginatedData<Submission>,
    filters: { search?: string }
}>) {
    const isSuperAdmin = auth.user.role?.key === 'superadmin';
    const [search, setSearch] = React.useState(filters.search || '');
    const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
    const [dialogTargetIds, setDialogTargetIds] = React.useState<number[] | null>(null);
    const [deleteTargetIds, setDeleteTargetIds] = React.useState<number[] | null>(null);
    const [deleting, setDeleting] = React.useState(false);

    const forceForm = useForm({
        submission_ids: [] as number[],
        reason: '',
        skip_processor: false,
    });

    const visibleIds = React.useMemo(
        () => submissions.data.map((s) => s.id),
        [submissions.data]
    );

    React.useEffect(() => {
        setSelectedIds([]);
    }, [submissions.data]);

    const completableSelectedIds = React.useMemo(
        () =>
            submissions.data
                .filter((s) => selectedIds.includes(s.id) && (s.status === 'pending' || s.status === 'returned'))
                .map((s) => s.id),
        [submissions.data, selectedIds]
    );

    const allVisibleSelected =
        visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedIds(visibleIds);
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelectOne = (id: number, checked: boolean) => {
        setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((item) => item !== id)));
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

    const openForceCompleteDialog = (ids: number[]) => {
        setDialogTargetIds(ids);
        forceForm.setData({
            submission_ids: ids,
            reason: '',
            skip_processor: false,
        });
        forceForm.clearErrors();
    };

    const closeForceCompleteDialog = () => {
        setDialogTargetIds(null);
        forceForm.reset();
        forceForm.clearErrors();
    };

    const submitForceComplete = (e: React.FormEvent) => {
        e.preventDefault();
        if (!dialogTargetIds || dialogTargetIds.length === 0) return;

        if (forceForm.data.reason.trim().length < 3) {
            toast.error('Alasan penyelesaian wajib diisi (minimal 3 karakter).');
            return;
        }

        forceForm.post(route('admin.submissions.bulk-force-complete'), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Approval pengajuan terpilih berhasil ditandai selesai.');
                setSelectedIds((prev) => prev.filter((id) => !dialogTargetIds.includes(id)));
                closeForceCompleteDialog();
            },
            onError: (errs) => {
                toast.error(errs.reason || 'Gagal menyelesaikan approval.');
            },
        });
    };

    // Debounce search
    React.useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (search !== (filters.search || '')) {
                import('@inertiajs/react').then(m => m.router.get(route('admin.forms.submissions', form.id), { search }, {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                }));
            }
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [search, form.id]);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-4">
                    <h2 className="font-semibold text-lg sm:text-xl text-gray-800 leading-tight truncate flex-1 min-w-0">
                        Submissions: {form.name}
                    </h2>
                    <Button variant="ghost" size="sm" className="h-8 gap-1 shrink-0 text-muted-foreground hover:bg-success/10 hover:text-success-text" asChild>
                        <Link href={route('admin.forms.index')}>
                            <ArrowLeft className="h-4 w-4" />
                            <span className="hidden sm:inline">Back to Forms</span>
                            <span className="sm:hidden">Back</span>
                        </Link>
                    </Button>
                </div>
            }
        >
            <Head title={`Submissions - ${form.name}`} />

            <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                <Card className="border-slate-200">
                    <CardHeader>
                        <CardTitle>All Submissions</CardTitle>
                        <CardDescription>
                            Viewing all entries submitted for <strong>{form.name}</strong>.
                        </CardDescription>
                    </CardHeader>
                    <div className="p-6 pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="relative max-w-sm w-full">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Search by submitter or subject..."
                                className="pl-9"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        {isSuperAdmin && selectedIds.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {completableSelectedIds.length > 0 && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => openForceCompleteDialog(completableSelectedIds)}
                                        className="bg-primary hover:bg-primary/90 text-white"
                                    >
                                        <ShieldCheck className="mr-1.5 h-4 w-4" />
                                        Tandai Selesai ({completableSelectedIds.length})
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
                            </div>
                        )}
                    </div>
                    <CardContent className="p-0">
                        {/* Mobile Card Layout */}
                        <div className="sm:hidden divide-y divide-slate-100">
                            {submissions.data.map(sub => (
                                <div key={sub.id} className="p-3.5 space-y-2.5">
                                    <div className="flex items-start gap-2.5">
                                        {isSuperAdmin && (
                                            <Checkbox
                                                checked={selectedIds.includes(sub.id)}
                                                onCheckedChange={(checked) => toggleSelectOne(sub.id, checked === true)}
                                                aria-label={`Select submission ${sub.id}`}
                                                className="mt-1"
                                            />
                                        )}
                                        <Link
                                            href={route('submissions.show', [sub.id, { source: 'admin-submissions', form_id: form.id }])}
                                            className="block flex-1 min-w-0 hover:bg-slate-50 active:bg-slate-100 transition-colors rounded"
                                        >
                                        <div className="flex justify-between items-start gap-3">
                                            <div className="flex-1 min-w-0 relative">
                                                {/* Subject */}
                                                <p className="text-sm font-semibold text-slate-900 truncate pr-2">
                                                    {sub.subject || 'No Subject'}
                                                </p>

                                                {/* Meta: User & Date */}
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 truncate">
                                                    <span className="font-medium text-slate-700 shrink-0">{sub.user?.name}</span>
                                                    <span className="text-slate-300">•</span>
                                                    <span className="truncate">{new Date(sub.created_at).toLocaleDateString()}</span>
                                                </div>

                                                {/* Approvals (Minimalist) */}
                                                {sub.approvals && sub.approvals.length > 0 && (
                                                    <div className="flex items-center gap-1 mt-2">
                                                        {sub.approvals.map((app: any, idx: number) => (
                                                            <ApprovalChainItem key={idx} approval={app} index={idx} className="scale-90 origin-left" />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Status Badge */}
                                            <div className="flex flex-col items-end gap-2">
                                                <Badge variant={
                                                    sub.status === 'approved' ? 'default' :
                                                        sub.status === 'rejected' ? 'destructive' : 'secondary'
                                                } className={cn(
                                                    "capitalize shadow-none font-normal h-6 px-2 shrink-0",
                                                    sub.status === 'approved' && "bg-success/15 text-success-text hover:bg-success/15 hover:text-success-text",
                                                    sub.status === 'rejected' && "bg-destructive/15 text-destructive-text hover:bg-destructive/15 hover:text-destructive-text",
                                                    sub.status === 'pending' && "bg-warning/15 text-warning-text hover:bg-warning/15 hover:text-warning-text",
                                                    sub.status === 'returned' && "bg-amber-100 text-amber-800 hover:bg-amber-100"
                                                )}>
                                                    {sub.status}
                                                </Badge>
                                            </div>
                                        </div>
                                        </Link>
                                    </div>
                                    {isSuperAdmin && (
                                        <div className="flex gap-2">
                                            {(sub.status === 'pending' || sub.status === 'returned') && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => openForceCompleteDialog([sub.id])}
                                                    className="flex-1 border-primary/30 text-primary hover:bg-primary/5"
                                                >
                                                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                                                    Tandai Selesai
                                                </Button>
                                            )}
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setDeleteTargetIds([sub.id])}
                                                className="border-red-200 text-red-600 hover:bg-red-50"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            ))}
                            {submissions.data.length === 0 && (
                                <EmptyState
                                    icon={Eye}
                                    title="No submissions yet"
                                    description="This form hasn't received any entries yet."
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
                                        <th className="px-6 py-4">Subject</th>
                                        <th className="px-6 py-4">Submitted At</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Approvals</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {submissions.data.map(sub => (
                                        <tr key={sub.id} className="hover:bg-muted/50 transition-colors">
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
                                                    <span className="text-xs text-slate-500 flex items-center gap-1">
                                                        <Mail className="h-3 w-3" /> {sub.user?.email}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="font-medium text-slate-900 line-clamp-1 max-w-[200px]" title={sub.subject || ''}>
                                                    {sub.subject || <span className="text-slate-400 italic">No Subject</span>}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500">
                                                {new Date(sub.created_at).toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4">
                                                <Badge variant={
                                                    sub.status === 'approved' ? 'default' :
                                                        sub.status === 'rejected' ? 'destructive' : 'secondary'
                                                } className={cn(
                                                    "capitalize shadow-none font-normal",
                                                    sub.status === 'approved' && "bg-success/15 text-success-text hover:bg-success/15 hover:text-success-text",
                                                    sub.status === 'rejected' && "bg-destructive/15 text-destructive-text hover:bg-destructive/15 hover:text-destructive-text",
                                                    sub.status === 'pending' && "bg-warning/15 text-warning-text hover:bg-warning/15 hover:text-warning-text",
                                                    sub.status === 'returned' && "bg-amber-100 text-amber-800 hover:bg-amber-100"
                                                )}>
                                                    {sub.status === 'approved' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                                                    {sub.status === 'rejected' && <XCircle className="mr-1 h-3 w-3" />}
                                                    {sub.status === 'pending' && <Clock className="mr-1 h-3 w-3" />}
                                                    {sub.status === 'returned' && <Undo className="mr-1 h-3 w-3" />}
                                                    {sub.status}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {sub.approvals?.map((app: any, idx: number) => (
                                                        <ApprovalChainItem key={idx} approval={app} index={idx} />
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    <FileLinksMenu files={sub.file_links} variant="button" />
                                                    {isSuperAdmin && (sub.status === 'pending' || sub.status === 'returned') && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => openForceCompleteDialog([sub.id])}
                                                            className="border-primary/30 text-primary hover:bg-primary/5"
                                                            title="Tandai approval pengajuan ini selesai"
                                                        >
                                                            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                                                            Selesaikan
                                                        </Button>
                                                    )}
                                                    <Button variant="ghost" size="sm" asChild className="text-primary hover:text-primary hover:bg-primary/10">
                                                        <Link href={route('submissions.show', [sub.id, { source: 'admin-submissions', form_id: form.id }])}>
                                                            <Eye className="mr-2 h-4 w-4" /> View Details
                                                        </Link>
                                                    </Button>
                                                    {isSuperAdmin && (
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => setDeleteTargetIds([sub.id])}
                                                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                                            title="Hapus pengajuan permanen"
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
                                            <td colSpan={isSuperAdmin ? 7 : 6} className="p-0">
                                                <EmptyState
                                                    icon={Eye}
                                                    title="No submissions yet"
                                                    description="This form hasn't received any entries yet."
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

            <Dialog open={!!dialogTargetIds} onOpenChange={(open) => !open && closeForceCompleteDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tandai Approval Selesai (Superadmin)</DialogTitle>
                        <DialogDescription>
                            {dialogTargetIds && dialogTargetIds.length > 1
                                ? `${dialogTargetIds.length} pengajuan (pending/returned) akan ditandai selesai (Approved) beserta seluruh sisa tahap approval-nya.`
                                : `Seluruh sisa tahap approval pada pengajuan #${dialogTargetIds?.[0]} akan ditandai selesai (Approved) dan dicatat di Audit Trail.`}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitForceComplete} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label htmlFor="bulk-force-reason">Alasan / Keterangan (Wajib)</Label>
                            <Textarea
                                id="bulk-force-reason"
                                value={forceForm.data.reason}
                                onChange={(e) => forceForm.setData('reason', e.target.value)}
                                placeholder="Contoh: Approver lama sudah diganti, diselesaikan oleh Superadmin..."
                                className="min-h-[100px]"
                                required
                            />
                            {forceForm.errors.reason && (
                                <p className="text-xs text-destructive">{forceForm.errors.reason}</p>
                            )}
                        </div>

                        <div className="flex items-start space-x-2.5 rounded-lg border bg-slate-50 p-3">
                            <Checkbox
                                id="skip-processor-bulk"
                                checked={forceForm.data.skip_processor}
                                onCheckedChange={(checked) => forceForm.setData('skip_processor', checked === true)}
                            />
                            <div className="grid gap-1 leading-none">
                                <label
                                    htmlFor="skip-processor-bulk"
                                    className="text-xs sm:text-sm font-medium text-slate-800 cursor-pointer"
                                >
                                    Lewati antrean Admin Proses (jika form memiliki Processor)
                                </label>
                                <p className="text-[11px] text-muted-foreground">
                                    Centang jika dokumen lama ini tidak perlu ditindaklanjuti lagi oleh Admin Proses.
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

// Helper for consistency if needed, but Submissions usually has its own specific needs
interface SubmissionsProps {
    form: Form;
    submissions: PaginatedData<Submission>;
}
