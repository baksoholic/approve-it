import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/Components/ui/avatar';
import { SubmissionStatusBadge } from '@/Components/SubmissionStatusBadge';
import { CheckCircle2, XCircle, Clock, Activity, ArrowLeft, Check, X, AlertCircle, Archive, Undo, RotateCcw, ClipboardCheck, Send, Flag, ShieldCheck, Trash2 } from 'lucide-react';
import { format, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import { SubmissionDetail, Approval } from '@/types/forms';
import { QuestionRenderer } from '../Forms/Partials/QuestionRenderer';
import { useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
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
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';
import { Checkbox } from '@/Components/ui/checkbox';
import { RichTextEditor } from '@/Components/RichTextEditor';
import { sanitizeHtml } from '@/lib/sanitize-html';
import { toast } from 'sonner';

export default function Show({
    auth,
    submission,
    canApprove,
    canEdit,
    canProcess,
    canForceComplete,
    canDelete,
}: PageProps<{
    submission: SubmissionDetail;
    canApprove?: boolean;
    canEdit?: boolean;
    canProcess?: boolean;
    canForceComplete?: boolean;
    canDelete?: boolean;
}>) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deletingSubmission, setDeletingSubmission] = useState(false);
    const [actionType, setActionType] = useState<'approved' | 'rejected' | 'returned' | null>(null);
    const { data, setData, patch, processing, reset } = useForm({
        status: 'approved',
        note: '',
    });

    const [revertTarget, setRevertTarget] = useState<Approval | null>(null);
    const revertForm = useForm({
        reason: '',
    });

    const [processActionType, setProcessActionType] = useState<'complete' | 'return' | null>(null);
    const processForm = useForm({
        action: 'complete' as 'complete' | 'return',
        note: '',
    });

    const [showForceCompleteDialog, setShowForceCompleteDialog] = useState(false);
    const forceCompleteForm = useForm({
        reason: '',
        skip_processor: false,
    });

    const revertLogs = submission.logs.filter((log) => log.action === 'reverted');

    // Build horizontal approval stepper nodes
    type StepVisualStatus = 'completed' | 'active' | 'returned' | 'rejected' | 'waiting';
    const flowNodes: {
        key: string;
        label: string;
        person: string;
        status: StepVisualStatus;
        kind: 'submit' | 'approval' | 'process' | 'done';
    }[] = (() => {
        const nodes: {
            key: string;
            label: string;
            person: string;
            status: StepVisualStatus;
            kind: 'submit' | 'approval' | 'process' | 'done';
        }[] = [
            {
                key: 'submitted',
                label: 'Diajukan',
                person: submission.user.name,
                status: submission.status === 'returned' ? 'returned' : 'completed',
                kind: 'submit',
            },
        ];

        const orderedApprovals = [...submission.approvals].sort((a, b) => a.order - b.order);
        const isParallel = submission.form.approval_type === 'parallel';

        orderedApprovals.forEach((app) => {
            let stepStatus: StepVisualStatus = 'waiting';
            if (app.status === 'approved') {
                stepStatus = 'completed';
            } else if (app.status === 'rejected') {
                stepStatus = 'rejected';
            } else if (app.status === 'returned') {
                stepStatus = 'returned';
            } else if (submission.status === 'pending') {
                if (isParallel || app.order === submission.current_step) {
                    stepStatus = 'active';
                }
            }

            nodes.push({
                key: `approval-${app.id}`,
                label: `Approval ${app.order}`,
                person: app.user.name,
                status: stepStatus,
                kind: 'approval',
            });
        });

        const hasProcessor = Boolean(submission.form.processor || submission.processing_status);
        if (hasProcessor) {
            let procStatus: StepVisualStatus = 'waiting';
            if (submission.processing_status === 'completed') {
                procStatus = 'completed';
            } else if (submission.processing_status === 'returned') {
                procStatus = 'returned';
            } else if (submission.status === 'approved' && submission.processing_status === 'pending') {
                procStatus = 'active';
            }

            nodes.push({
                key: 'processor',
                label: 'Admin Proses',
                person: submission.processor?.name || submission.form.processor?.name || 'Processor',
                status: procStatus,
                kind: 'process',
            });
        }

        const isFullyDone =
            submission.status === 'approved' &&
            (!hasProcessor || submission.processing_status === 'completed');

        nodes.push({
            key: 'final',
            label: 'Selesai',
            person: isFullyDone ? 'Selesai' : submission.status === 'rejected' ? 'Ditolak' : 'Menunggu',
            status: isFullyDone ? 'completed' : submission.status === 'rejected' ? 'rejected' : 'waiting',
            kind: 'done',
        });

        return nodes;
    })();

    // Check if current user is an active pending approver
    const myPendingApproval = canApprove
        ? submission.approvals.find(
              app => app.user.id === auth.user.id && app.status === 'pending'
          )
        : undefined;

    const openDialog = (type: 'approved' | 'rejected' | 'returned') => {
        setActionType(type);
        setData('status', type);
        setData('note', '');
    };

    const closeDialog = () => {
        setActionType(null);
        reset();
    };

    const submitApproval = (e: React.FormEvent) => {
        e.preventDefault();
        patch(route('submissions.update-status', submission.id), {
            onSuccess: () => closeDialog(),
        });
    };

    const openRevertDialog = (approval: Approval) => {
        setRevertTarget(approval);
        revertForm.setData('reason', '');
        revertForm.clearErrors();
    };

    const closeRevertDialog = () => {
        setRevertTarget(null);
        revertForm.reset();
        revertForm.clearErrors();
    };

    const submitRevert = (e: React.FormEvent) => {
        e.preventDefault();
        if (!revertTarget) return;

        if (revertForm.data.reason.trim().length < 3) {
            toast.error('Alasan pembatalan wajib diisi (minimal 3 karakter).');
            return;
        }

        revertForm.patch(route('submissions.revert-approval', [submission.id, revertTarget.id]), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Persetujuan berhasil dibatalkan.');
                closeRevertDialog();
            },
            onError: (errs) => {
                const msg = errs.reason || 'Gagal membatalkan persetujuan.';
                toast.error(msg);
            },
        });
    };

    const openProcessDialog = (action: 'complete' | 'return') => {
        setProcessActionType(action);
        processForm.setData({ action, note: '' });
        processForm.clearErrors();
    };

    const closeProcessDialog = () => {
        setProcessActionType(null);
        processForm.reset();
        processForm.clearErrors();
    };

    const submitProcess = (e: React.FormEvent) => {
        e.preventDefault();
        if (!processActionType) return;

        if (processActionType === 'return' && processForm.data.note.trim().length === 0) {
            toast.error('Alasan pengembalian wajib diisi.');
            return;
        }

        processForm.post(route('submissions.process', submission.id), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    processActionType === 'complete'
                        ? 'Dokumen telah ditandai selesai diproses.'
                        : 'Dokumen dikembalikan ke pemohon.'
                );
                closeProcessDialog();
            },
            onError: (errs) => {
                toast.error(errs.note || 'Gagal memproses dokumen.');
            },
        });
    };

    const openForceCompleteDialog = () => {
        forceCompleteForm.setData({
            reason: '',
            skip_processor: false,
        });
        forceCompleteForm.clearErrors();
        setShowForceCompleteDialog(true);
    };

    const closeForceCompleteDialog = () => {
        setShowForceCompleteDialog(false);
        forceCompleteForm.reset();
        forceCompleteForm.clearErrors();
    };

    const submitForceComplete = (e: React.FormEvent) => {
        e.preventDefault();
        if (forceCompleteForm.data.reason.trim().length < 3) {
            toast.error('Alasan penyelesaian wajib diisi (minimal 3 karakter).');
            return;
        }

        forceCompleteForm.post(route('admin.submissions.force-complete', submission.id), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Approval pengajuan telah ditandai selesai.');
                closeForceCompleteDialog();
            },
            onError: (errs) => {
                toast.error(errs.reason || 'Gagal menyelesaikan approval.');
            },
        });
    };

    // Determine source for back button
    const { backRoute, backLabel } = (() => {
        const params = new URLSearchParams(window.location.search);
        const source = params.get('source');

        if (source === 'my-submissions') return { backRoute: route('user.forms.index', { tab: 'my-submissions' }), backLabel: 'My Submissions' };
        if (source === 'approvals') return { backRoute: route('user.forms.index', { tab: 'approvals' }), backLabel: 'Approvals' };
        if (source === 'history') return { backRoute: route('user.forms.index', { tab: 'history' }), backLabel: 'History' };
        if (source === 'processing') return { backRoute: route('admin.processing.index'), backLabel: 'Processing Queue' };
        if (source === 'admin-submissions') {
            const formId = params.get('form_id');
            return {
                backRoute: formId ? route('admin.forms.submissions', formId) : route('admin.forms.index'),
                backLabel: 'Submissions List'
            };
        }
        if (source === 'archives') return { backRoute: route('admin.archives.index'), backLabel: 'Archives' };
        return { backRoute: route('user.forms.index'), backLabel: 'Forms' };
    })();

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold text-base sm:text-xl text-gray-800 leading-tight truncate">
                        Submission #{submission.id}
                    </h2>
                    <Button variant="ghost" size="sm" className="h-8 gap-1 text-muted-foreground hover:bg-success/10 hover:text-success-text shrink-0" asChild>
                        <Link href={backRoute}>
                            <ArrowLeft className="h-4 w-4" />
                            <span className="hidden sm:inline">Back to {backLabel}</span>
                            <span className="sm:hidden">Back</span>
                        </Link>
                    </Button>
                </div>
            }
        >
            <Head title={`Submission #${submission.id}`} />

            <div className="py-4 sm:py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">

                {/* Horizontal Approval Progress Stepper */}
                <Card className="border-slate-200/80 shadow-sm bg-white overflow-hidden">
                    <CardContent className="p-4 sm:p-6">
                        <div className="flex items-center justify-between gap-2 mb-4">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="h-2.5 w-2.5 rounded-full bg-primary shrink-0" />
                                <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                                    Alur Persetujuan ({submission.form.approval_type === 'parallel' ? 'Paralel' : 'Berurutan'})
                                </h3>
                            </div>
                            <SubmissionStatusBadge status={submission.status} className="shrink-0" />
                        </div>

                        <div className="overflow-x-auto pb-2">
                            <div className="relative flex items-start justify-between min-w-[540px] px-2 pt-1">
                                {/* Connecting baseline */}
                                <div className="absolute top-6 left-10 right-10 h-0.5 bg-slate-200 rounded-full" />

                                {flowNodes.map((node) => {
                                    const circleClass =
                                        node.status === 'completed'
                                            ? 'bg-gradient-to-br from-primary to-emerald-500 border-primary text-white shadow-sm'
                                            : node.status === 'active'
                                                ? 'bg-gradient-to-br from-primary to-secondary border-primary text-white pulse-step-ring'
                                                : node.status === 'returned'
                                                    ? 'bg-amber-50 border-amber-400 text-amber-700'
                                                    : node.status === 'rejected'
                                                        ? 'bg-red-50 border-red-400 text-red-700'
                                                        : 'bg-white border-slate-200 text-slate-400';

                                    const labelClass =
                                        node.status === 'completed'
                                            ? 'text-primary font-semibold'
                                            : node.status === 'active'
                                                ? 'text-slate-900 font-semibold'
                                                : node.status === 'returned'
                                                    ? 'text-amber-700 font-semibold'
                                                    : node.status === 'rejected'
                                                        ? 'text-red-700 font-semibold'
                                                        : 'text-slate-400 font-medium';

                                    return (
                                        <div key={node.key} className="relative z-10 flex flex-col items-center text-center flex-1 px-2">
                                            <div className={cn(
                                                "h-11 w-11 rounded-full border-2 flex items-center justify-center transition-all",
                                                circleClass
                                            )}>
                                                {node.status === 'completed' ? (
                                                    <Check className="h-5 w-5" />
                                                ) : node.status === 'rejected' ? (
                                                    <X className="h-5 w-5" />
                                                ) : node.status === 'returned' ? (
                                                    <Undo className="h-4 w-4" />
                                                ) : node.status === 'active' ? (
                                                    <Clock className="h-5 w-5" />
                                                ) : node.kind === 'submit' ? (
                                                    <Send className="h-4 w-4" />
                                                ) : node.kind === 'process' ? (
                                                    <ClipboardCheck className="h-4 w-4" />
                                                ) : node.kind === 'done' ? (
                                                    <Flag className="h-4 w-4" />
                                                ) : (
                                                    <Clock className="h-4 w-4" />
                                                )}
                                            </div>
                                            <span className={cn("mt-2 text-xs leading-tight", labelClass)}>
                                                {node.label}
                                            </span>
                                            <span className="mt-0.5 text-[11px] text-slate-500 max-w-[120px] truncate" title={node.person}>
                                                {node.person}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                    {/* --- LEFT: Submission Details --- */}
                    <div className="md:col-span-2 space-y-4 sm:space-y-6 min-w-0">
                        <Card className="border-slate-200/80 shadow-sm bg-white">
                            <CardHeader className="p-4 sm:p-6">
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 sm:gap-4">
                                    <div className="min-w-0 flex-1">
                                        <CardTitle className="text-lg sm:text-xl truncate">{submission.subject || 'No Subject'}</CardTitle>
                                        <CardDescription className="text-xs sm:text-sm truncate">
                                            #{submission.id} • {submission.form.name} • by {submission.user.name}
                                        </CardDescription>
                                    </div>
                                    <SubmissionStatusBadge status={submission.status} className="shrink-0 self-start" />
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-0 px-0 sm:px-0">
                                {/* Render Form Fields */}
                                <div className="divide-y divide-gray-100">
                                    {submission.form.fields.map((field, index) => {
                                        // Find value
                                        const submissionValue = submission.values.find(v => v.form_field_id === field.id);
                                        let rawValue = submissionValue?.value;

                                        // Parse JSON if needed
                                        let parsedValue = rawValue;
                                        if (rawValue && (field.type === 'checkbox' || field.type === 'file')) {
                                            try {
                                                parsedValue = JSON.parse(rawValue);
                                            } catch (e) {
                                                // Fallback to raw string
                                            }
                                        }

                                        return (
                                            <div key={field.id} className="py-2">
                                                <QuestionRenderer
                                                    field={field}
                                                    stepNumber={index + 1}
                                                    value={parsedValue}
                                                    onChange={() => { }} // No-op
                                                    readOnly={true}
                                                    submissionId={submission.id}
                                                    valueId={submissionValue?.id}
                                                    canEdit={Boolean(canEdit)}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>

                    </div>

                    {/* --- RIGHT: Actions & History --- */}
                    <div className="md:col-span-1 space-y-4 sm:space-y-6">

                        {/* 0. Archiver Actions (Visible only for archiver) */}
                        {/* @ts-ignore - Role checking might need strict typing */}
                        {auth.user.role?.key === 'archiver' && (
                            <Card className="border-orange-200 bg-orange-50">
                                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                                    <div className="flex items-center gap-2">
                                        <Archive className="h-4 w-4 sm:h-5 sm:w-5 text-orange-600" />
                                        <CardTitle className="text-base sm:text-lg text-orange-800">Archive Actions</CardTitle>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
                                    <div className="space-y-3 sm:space-y-4">
                                        <p className="text-xs sm:text-sm text-orange-700">
                                            {(() => {
                                                if (!submission.archived_at) return 'This submission is currently active (unarchived).';
                                                const date = new Date(submission.archived_at);
                                                return isValid(date)
                                                    ? `Archived on ${format(date, 'PPP')}`
                                                    : `Archived on ${submission.archived_at}`;
                                            })()}
                                        </p>
                                        <Button
                                            onClick={() => {
                                                if (confirm(submission.archived_at ? 'Unarchive this submission?' : 'Archive this submission?')) {
                                                    // @ts-ignore
                                                    patch(route('admin.archives.toggle', submission.id));
                                                }
                                            }}
                                            disabled={processing}
                                            variant="outline"
                                            size="sm"
                                            className={cn(
                                                "w-full border-orange-300 text-orange-700 hover:bg-orange-100 hover:text-orange-800 h-9 sm:h-10",
                                                submission.archived_at && "bg-orange-100"
                                            )}
                                        >
                                            {submission.archived_at ? (
                                                <>
                                                    <Undo className="mr-2 h-4 w-4" /> Unarchive
                                                </>
                                            ) : (
                                                <>
                                                    <Archive className="mr-2 h-4 w-4" /> Archive
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* 0.5 Superadmin Override: Complete Stuck Pending/Returned Approvals or Delete */}
                        {(canForceComplete || canDelete) && (
                            <Card className="border-primary/30 bg-primary/5 shadow-sm">
                                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                                        <CardTitle className="text-base sm:text-lg text-primary">Superadmin Override</CardTitle>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0 space-y-2.5">
                                    {canForceComplete && (
                                        <>
                                            <p className="text-xs sm:text-sm text-slate-600">
                                                Jika approver sudah diganti atau pengajuan berstatus <strong>pending/returned</strong> macet, Anda dapat menandainya sebagai <strong>selesai (Approved)</strong>.
                                            </p>
                                            <Button
                                                type="button"
                                                onClick={openForceCompleteDialog}
                                                size="sm"
                                                className="w-full bg-primary hover:bg-primary/90 text-white"
                                            >
                                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                                Tandai Approval Selesai
                                            </Button>
                                        </>
                                    )}
                                    {canDelete && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setShowDeleteDialog(true)}
                                            className="w-full border-red-300 text-red-700 hover:bg-red-50 hover:text-red-800"
                                        >
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Hapus Pengajuan Permanen
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* 1. Action Card (Visible only if pending approval) */}
                        {myPendingApproval && (
                            <Alert className="border-primary/20 bg-primary/5">
                                <AlertCircle className="h-4 w-4 text-primary" />
                                <AlertTitle className="text-primary font-semibold">Action Required</AlertTitle>
                                <AlertDescription className="mt-2">
                                    <p className="text-sm text-gray-600 mb-3">
                                        This submission is waiting for your review (Step {myPendingApproval.order}).
                                    </p>
                                    <div className="flex gap-2 flex-wrap">
                                        <Button
                                            onClick={() => openDialog('approved')}
                                            className="flex-1 bg-primary hover:bg-primary/90 text-white"
                                        >
                                            <Check className="mr-2 h-4 w-4" /> Approve
                                        </Button>
                                        <Button
                                            onClick={() => openDialog('returned')}
                                            variant="secondary"
                                            className="flex-1 bg-warning/20 text-warning-text hover:bg-warning/30"
                                        >
                                            <Undo className="mr-2 h-4 w-4" /> Revision
                                        </Button>
                                        <Button
                                            onClick={() => openDialog('rejected')}
                                            variant="destructive"
                                            className="flex-1"
                                        >
                                            <X className="mr-2 h-4 w-4" /> Reject
                                        </Button>
                                    </div>
                                </AlertDescription>
                            </Alert>
                        )}

                        {/* 1.5 Submitter Action: Edit if Returned */}
                        {submission.status === 'returned' && auth.user.id === submission.user_id && (
                            <Alert className="border-warning/20 bg-warning/5">
                                <AlertCircle className="h-4 w-4 text-warning-text" />
                                <AlertTitle className="text-warning-text font-semibold">Revision Requested</AlertTitle>
                                <AlertDescription className="mt-2">
                                    <p className="text-sm text-gray-600 mb-3">
                                        This submission has been returned for revision. Please check the notes and update your submission.
                                    </p>
                                    <Button asChild className="w-full bg-warning text-white hover:bg-warning/90">
                                        <Link href={route('submissions.edit', submission.id)}>
                                            Edit Submission
                                        </Link>
                                    </Button>
                                </AlertDescription>
                            </Alert>
                        )}

                        {/* 1.6 Post-Approval Admin Processor Action & Status */}
                        {(canProcess || submission.processing_status || submission.form.processor) && (
                            <Card className={cn(
                                submission.processing_status === 'completed'
                                    ? "border-emerald-200 bg-emerald-50/50"
                                    : submission.processing_status === 'pending'
                                        ? "border-blue-200 bg-blue-50/50"
                                        : "border-slate-200"
                            )}>
                                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <ClipboardCheck className={cn(
                                                "h-4 w-4 sm:h-5 sm:w-5",
                                                submission.processing_status === 'completed' ? "text-emerald-600" : "text-blue-600"
                                            )} />
                                            <CardTitle className="text-base sm:text-lg">Admin Processing</CardTitle>
                                        </div>
                                        {submission.processing_status && (
                                            <Badge variant="outline" className={cn(
                                                "text-[11px] capitalize",
                                                submission.processing_status === 'completed' && "bg-emerald-100 text-emerald-800 border-emerald-200",
                                                submission.processing_status === 'pending' && "bg-amber-100 text-amber-800 border-amber-200",
                                                submission.processing_status === 'returned' && "bg-red-100 text-red-800 border-red-200"
                                            )}>
                                                {submission.processing_status === 'completed'
                                                    ? 'Selesai Diproses'
                                                    : submission.processing_status === 'pending'
                                                        ? 'Menunggu Proses'
                                                        : 'Dikembalikan'}
                                            </Badge>
                                        )}
                                    </div>
                                </CardHeader>
                                <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0 space-y-3">
                                    <div className="text-xs sm:text-sm text-gray-600 space-y-1">
                                        <p>
                                            Personil Pemroses:{' '}
                                            <span className="font-medium text-gray-900">
                                                {submission.processor?.name || submission.form.processor?.name || '-'}
                                            </span>
                                        </p>
                                        {submission.processed_at && (
                                            <p className="text-xs text-gray-500">
                                                Waktu Proses: {format(new Date(submission.processed_at), 'MMM d, yyyy HH:mm')}
                                            </p>
                                        )}
                                        {!submission.processing_status && submission.status === 'pending' && (
                                            <p className="text-xs text-gray-500">
                                                Akan masuk antrean pemroses setelah seluruh tahap approval disetujui.
                                            </p>
                                        )}
                                    </div>

                                    {submission.processing_note && (
                                        <div className="text-xs sm:text-sm text-gray-700 bg-white border rounded p-2.5">
                                            <span className="font-semibold">Catatan: </span>
                                            {submission.processing_note}
                                        </div>
                                    )}

                                    {canProcess && (
                                        <div className="flex gap-2 pt-1">
                                            <Button
                                                onClick={() => openProcessDialog('complete')}
                                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                size="sm"
                                            >
                                                <CheckCircle2 className="mr-1.5 h-4 w-4" />
                                                Selesai Diproses
                                            </Button>
                                            <Button
                                                onClick={() => openProcessDialog('return')}
                                                variant="outline"
                                                size="sm"
                                                className="border-amber-300 text-amber-800 hover:bg-amber-50"
                                            >
                                                <Undo className="mr-1.5 h-4 w-4" />
                                                Kembalikan
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* 2. Approval Workflow (Moved Up) */}
                        <Card>
                            <CardHeader className="p-4 sm:p-6">
                                <CardTitle className="text-base sm:text-lg">Approval Workflow</CardTitle>
                            </CardHeader>
                            <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
                                <div className="space-y-3 sm:space-y-4">
                                    {submission.approvals.map((approval) => (
                                        <div key={approval.id} className={cn(
                                            "flex items-start gap-3 sm:gap-4 p-2.5 sm:p-3 rounded-lg border",
                                            approval.id === myPendingApproval?.id ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20" : "bg-white border-gray-100"
                                        )}>
                                            {/* User Avatar */}
                                            <Avatar className="h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 mt-0.5">
                                                <AvatarImage
                                                    src={approval.user.avatar ? `/storage/${approval.user.avatar}` : ''}
                                                    alt={approval.user.name}
                                                />
                                                <AvatarFallback className="text-xs sm:text-sm">
                                                    {approval.user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 space-y-1 min-w-0">
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="font-medium text-xs sm:text-sm truncate">{approval.user.name}</p>
                                                    <span className="text-[10px] sm:text-xs text-gray-500 shrink-0">
                                                        Step {approval.order}
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                        <Badge variant="outline" className={cn(
                                                            "text-[10px] sm:text-xs capitalize font-normal border-transparent",
                                                            approval.status === 'approved' && "bg-success/15 text-success-text",
                                                            approval.status === 'rejected' && "bg-destructive/15 text-destructive-text",
                                                            approval.status === 'returned' && "bg-amber-100 text-amber-800",
                                                            approval.status === 'pending' && "bg-warning/15 text-warning-text"
                                                        )}>
                                                            {approval.status === 'approved' && <CheckCircle2 className="mr-1 h-2.5 w-2.5 sm:h-3 sm:w-3" />}
                                                            {approval.status === 'rejected' && <XCircle className="mr-1 h-2.5 w-2.5 sm:h-3 sm:w-3" />}
                                                            {approval.status === 'returned' && <Undo className="mr-1 h-2.5 w-2.5 sm:h-3 sm:w-3" />}
                                                            {approval.status === 'pending' && <Clock className="mr-1 h-2.5 w-2.5 sm:h-3 sm:w-3" />}
                                                            {approval.status}
                                                        </Badge>
                                                        {approval.status !== 'pending' && (
                                                            <span className="text-[10px] sm:text-xs text-gray-400">
                                                                {format(new Date(approval.updated_at), 'MMM d, yy')}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {approval.can_revert && (
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => openRevertDialog(approval)}
                                                            className="h-6 px-2 text-[11px] text-amber-700 hover:text-amber-800 hover:bg-amber-50"
                                                            title="Batalkan keputusan approval ini"
                                                        >
                                                            <RotateCcw className="h-3 w-3 mr-1" />
                                                            Revert
                                                        </Button>
                                                    )}
                                                </div>
                                                {approval.note && (
                                                    <div
                                                        className="text-xs sm:text-sm text-gray-600 bg-gray-50 p-2 sm:p-3 rounded mt-2 prose prose-sm max-w-none [&_p]:m-0 [&_ul]:my-1 [&_ol]:my-1"
                                                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(approval.note) }}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {revertLogs.length > 0 && (
                                    <div className="mt-4 pt-3 border-t border-amber-200/70 space-y-2">
                                        <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                                            <RotateCcw className="h-3.5 w-3.5" />
                                            Riwayat Pembatalan Approval ({revertLogs.length})
                                        </p>
                                        <div className="space-y-2">
                                            {revertLogs.map((log) => {
                                                const reasonSplit = log.description.split('Reason: ');
                                                const summaryText = reasonSplit[0]?.trim();
                                                const reasonText = reasonSplit.slice(1).join('Reason: ').trim();
                                                return (
                                                    <div key={log.id} className="rounded-md bg-amber-50/80 border border-amber-200/80 p-2.5 text-xs space-y-1">
                                                        <div className="flex items-center justify-between gap-2 text-amber-900 font-medium">
                                                            <span>{log.user?.name}</span>
                                                            <span className="text-[10px] text-amber-700 font-normal">
                                                                {format(new Date(log.created_at), 'MMM d, yy HH:mm')}
                                                            </span>
                                                        </div>
                                                        <p className="text-amber-800">{summaryText}</p>
                                                        {reasonText && (
                                                            <p className="text-amber-950 bg-white/80 rounded px-2 py-1 border border-amber-200/60">
                                                                <span className="font-semibold">Alasan:</span> {reasonText}
                                                            </p>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* 3. Audit Log (Moved Down) */}
                        <Card>
                            <CardHeader className="p-4 sm:p-6">
                                <div className="flex items-center gap-2">
                                    <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                                    <CardTitle className="text-base sm:text-lg">Audit Trail</CardTitle>
                                </div>
                                <CardDescription className="text-xs sm:text-sm">Full history of changes</CardDescription>
                            </CardHeader>
                            <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
                                <div className="relative border-l border-gray-200 ml-2 sm:ml-3 space-y-6 sm:space-y-8 pb-4">
                                    {submission.logs.map((log) => (
                                        <div key={log.id} className="relative pl-4 sm:pl-6">
                                            {/* Dot */}
                                            <span className={`absolute -left-[5px] top-1.5 h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full ring-2 sm:ring-4 ring-white ${log.action === 'created' ? 'bg-blue-500' :
                                                log.action === 'approved' ? 'bg-green-500' :
                                                    log.action === 'rejected' ? 'bg-red-500' :
                                                        log.action === 'reverted' ? 'bg-amber-500' :
                                                            'bg-gray-400'
                                                }`} />

                                            <div className="flex flex-col gap-0.5 sm:gap-1">
                                                <span className="text-[10px] sm:text-xs text-gray-400 font-mono">
                                                    {format(new Date(log.created_at), 'MMM d, p')}
                                                </span>
                                                <p className="text-xs sm:text-sm font-medium text-gray-900">
                                                    {log.user.name}
                                                </p>
                                                <div className="text-xs sm:text-sm text-gray-600 break-words">
                                                    {(() => {
                                                        const reasonPrefix = "Reason: ";
                                                        if (log.description.includes(reasonPrefix)) {
                                                            const parts = log.description.split(reasonPrefix);
                                                            return (
                                                                <>
                                                                    <span>{parts[0].trim()}</span>
                                                                    <div className="mt-1 bg-amber-50 border border-amber-200/80 text-amber-950 p-1.5 sm:p-2 rounded text-xs">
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
                                                                        className="prose prose-sm max-w-none mt-1 bg-gray-50 p-1.5 sm:p-2 rounded [&_p]:m-0 text-xs"
                                                                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(parts.slice(1).join(notePrefix)) }}
                                                                    />
                                                                </>
                                                            );
                                                        }
                                                        return log.description;
                                                    })()}
                                                </div>
                                                <Badge variant="outline" className={cn(
                                                    "w-fit text-[10px] px-1.5 py-0 h-4 mt-0.5 sm:mt-1 capitalize font-normal border-transparent",
                                                    (log.action === 'approved' || log.action === 'force_approved') && "bg-success/15 text-success-text",
                                                    log.action === 'rejected' && "bg-destructive/15 text-destructive-text",
                                                    log.action === 'reverted' && "bg-amber-100 text-amber-800",
                                                    log.action === 'created' && "bg-blue-50 text-blue-600"
                                                )}>
                                                    {log.action === 'force_approved' ? 'Force Approved' : log.action}
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}

                                    {submission.logs.length === 0 && (
                                        <div className="text-sm text-gray-400 italic pl-6">
                                            No activity recorded.
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Approval Dialog */}
            <Dialog open={!!actionType} onOpenChange={(open) => !open && closeDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="capitalize">{actionType === 'returned' ? 'Request Revision' : (actionType + ' Submission')}</DialogTitle>
                        <DialogDescription>
                            {actionType === 'returned'
                                ? 'This will return the submission to the user for revision. A note is required.'
                                : `Are you sure you want to ${actionType} this submission?`
                            }
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitApproval} className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="note">Note / Comment {actionType === 'returned' ? '(Required)' : '(Optional)'}</Label>
                            <RichTextEditor
                                value={data.note}
                                onChange={(val) => setData('note', val)}
                                placeholder={actionType === 'returned' ? "Explain what needs to be revised..." : "Add any remarks..."}
                                className="focus-within:ring-primary focus-within:border-primary"
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                variant={actionType === 'rejected' ? 'destructive' : (actionType === 'returned' ? 'secondary' : 'default')}
                                className={actionType === 'approved' ? 'bg-primary hover:bg-primary/90' : (actionType === 'returned' ? 'bg-warning/20 text-warning-text border-warning/20 hover:bg-warning/30' : '')}
                            >
                                Confirm {actionType === 'returned' ? 'Revision Request' : (actionType === 'approved' ? 'Approval' : 'Rejection')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            {/* Post-Approval Processing Dialog */}
            <Dialog open={!!processActionType} onOpenChange={(open) => !open && closeProcessDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {processActionType === 'complete' ? 'Selesaikan Proses Dokumen' : 'Kembalikan Dokumen ke Pemohon'}
                        </DialogTitle>
                        <DialogDescription>
                            {processActionType === 'complete'
                                ? 'Tandai pengajuan yang telah disetujui ini sudah selesai diproses/dicairkan.'
                                : 'Pengajuan akan dikembalikan ke pemohon untuk diperbaiki dan perlu approval ulang.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitProcess} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label htmlFor="show-process-note">
                                {processActionType === 'return' ? 'Alasan Pengembalian (Wajib)' : 'Catatan Proses / No. Referensi (Opsional)'}
                            </Label>
                            <Textarea
                                id="show-process-note"
                                value={processForm.data.note}
                                onChange={(e) => processForm.setData('note', e.target.value)}
                                placeholder={
                                    processActionType === 'return'
                                        ? 'Tuliskan alasan pengembalian...'
                                        : 'Contoh: Sudah transfer / pencairan selesai...'
                                }
                                className="min-h-[100px]"
                                required={processActionType === 'return'}
                            />
                            {processForm.errors.note && (
                                <p className="text-xs text-destructive">{processForm.errors.note}</p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeProcessDialog}>
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={processForm.processing}
                                className={
                                    processActionType === 'complete'
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                        : 'bg-amber-600 hover:bg-amber-700 text-white'
                                }
                            >
                                {processActionType === 'complete' ? 'Konfirmasi Selesai' : 'Kembalikan Dokumen'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Superadmin Force Complete Approval Dialog */}
            <Dialog open={showForceCompleteDialog} onOpenChange={(open) => !open && closeForceCompleteDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tandai Approval Selesai (Superadmin)</DialogTitle>
                        <DialogDescription>
                            Seluruh tahap approval yang masih <strong>Pending</strong> pada pengajuan #{submission.id} akan ditandai{' '}
                            <strong>Approved</strong> dan tercatat di Audit Trail.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitForceComplete} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label htmlFor="force-complete-reason">Alasan / Keterangan (Wajib)</Label>
                            <Textarea
                                id="force-complete-reason"
                                value={forceCompleteForm.data.reason}
                                onChange={(e) => forceCompleteForm.setData('reason', e.target.value)}
                                placeholder="Contoh: Approver lama sudah diganti, diselesaikan oleh Superadmin..."
                                className="min-h-[100px]"
                                required
                            />
                            {forceCompleteForm.errors.reason && (
                                <p className="text-xs text-destructive">{forceCompleteForm.errors.reason}</p>
                            )}
                        </div>

                        {submission.form.processor && (
                            <div className="flex items-start space-x-2.5 rounded-lg border bg-slate-50 p-3">
                                <Checkbox
                                    id="skip-processor-show"
                                    checked={forceCompleteForm.data.skip_processor}
                                    onCheckedChange={(checked) => forceCompleteForm.setData('skip_processor', checked === true)}
                                />
                                <div className="grid gap-1 leading-none">
                                    <label
                                        htmlFor="skip-processor-show"
                                        className="text-xs sm:text-sm font-medium text-slate-800 cursor-pointer"
                                    >
                                        Lewati antrean Admin Proses ({submission.form.processor.name})
                                    </label>
                                    <p className="text-[11px] text-muted-foreground">
                                        Centang jika dokumen lama ini juga tidak perlu masuk antrean Processing Queue.
                                    </p>
                                </div>
                            </div>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeForceCompleteDialog}>
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={forceCompleteForm.processing}
                                className="bg-primary hover:bg-primary/90 text-white"
                            >
                                <ShieldCheck className="h-4 w-4 mr-1.5" />
                                Konfirmasi Selesai
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Revert Approval Dialog */}
            <Dialog open={!!revertTarget} onOpenChange={(open) => !open && closeRevertDialog()}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Batalkan Keputusan Approval (Revert)</DialogTitle>
                        <DialogDescription>
                            Status approval Step {revertTarget?.order} ({revertTarget?.user.name}) akan dikembalikan ke{' '}
                            <strong>Pending</strong>. Alasan pembatalan wajib diisi dan akan tersimpan permanen di Audit Trail.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitRevert} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label htmlFor="revert-reason">Alasan Pembatalan (Wajib)</Label>
                            <Textarea
                                id="revert-reason"
                                value={revertForm.data.reason}
                                onChange={(e) => revertForm.setData('reason', e.target.value)}
                                placeholder="Tuliskan alasan pembatalan persetujuan..."
                                className="min-h-[100px] focus-visible:ring-amber-500 focus-visible:border-amber-500"
                                required
                            />
                            {revertForm.errors.reason && (
                                <p className="text-xs text-destructive">{revertForm.errors.reason}</p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeRevertDialog}>
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={revertForm.processing}
                                className="bg-amber-600 hover:bg-amber-700 text-white"
                            >
                                <RotateCcw className="h-4 w-4 mr-1.5" />
                                Konfirmasi Revert Approval
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Superadmin Delete Submission Dialog */}
            <AlertDialog open={showDeleteDialog} onOpenChange={(open) => !open && !deletingSubmission && setShowDeleteDialog(false)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Pengajuan #{submission.id} Permanen?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Seluruh data pengajuan, nilai field, dan riwayat approval untuk pengajuan ini akan dihapus permanen dari database. File di Google Drive tetap aman dan tidak dihapus.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deletingSubmission}>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deletingSubmission}
                            onClick={(e) => {
                                e.preventDefault();
                                setDeletingSubmission(true);
                                router.delete(route('admin.submissions.destroy', submission.id), {
                                    onError: () => {
                                        toast.error('Gagal menghapus pengajuan.');
                                        setDeletingSubmission(false);
                                    },
                                });
                            }}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deletingSubmission ? 'Menghapus...' : 'Ya, Hapus Permanen'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AuthenticatedLayout >
    );
}
